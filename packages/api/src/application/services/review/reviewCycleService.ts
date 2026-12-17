import type { NewReviewCycle, ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { ExecutionReviewDao } from "../../database/dao/executionReviewDao";
import type { ProjectRecord } from "../../database/dao/projectDao";
import type { TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { requireOpenWork } from "../worktrees/worktreeRules";
import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import { isActiveSession } from "../../terminal/terminalSessionStatus";
import { publishedAgentAvailability, type AgentChoice, type SessionAgent } from "../../terminal/sessionAgentCatalog";
import type { SessionCatalogStatus } from "../terminal/sessionServiceStatus";
import type { ReviewCycleView, ReviewGetView } from "./reviewCycleView";
import { reviewDefaults } from "./reviewDefaults";
import { repositoryOf } from "../projects/localCheckoutService";
import type { TerminalOpenGuard } from "../terminal/terminalOpenGuard";
import { TaskError } from "../tasks/taskErrors";
import { requireNoActiveCycle, requireNoExecutionReview, requireNoOpenSessions, requireReviewChoices } from "./reviewStartChecks";
import { resolveReviewTarget, type ReviewPlanningSource } from "./reviewStartTarget";
import { upcomingBasis, type ReviewTarget } from "./reviewBasis";
import { requestReviewCycleAction, type ReviewRequestInput } from "./reviewCycleRequest";
import type { ReviewRetryBatches } from "./reviewRetryAgents";
import type { FixChoices } from "./reviewFixChoices";

export type ReviewStartInput = { taskId: string; projectId: string; actorId: string; requestKey: string; reviewer: AgentChoice; fixes: FixChoices; partial: boolean; allowOpenSessions: boolean; withoutCriteria?: boolean };
export type ReviewCycleServiceDeps = { cycles: Pick<ReviewCycleDao, "findOpen" | "findLatest" | "findByRequestKey" | "create" | "requestAction" | "view">; executionReviews: Pick<ExecutionReviewDao, "findLatestForTask">; taskSets: Pick<TaskSetLoader, "load">; sessions: Pick<TerminalExecutionDao, "sessionsOf">; choices: Pick<WorktreeChoiceDao, "state">; projects: { findById(projectId: string): Promise<ProjectRecord | null> }; guard: Pick<TerminalOpenGuard, "assertServiceRunning" | "requireCheckout" | "assertSkills" | "assertTools">; agents: ReadonlySet<SessionAgent>; catalog: SessionCatalogStatus; hostId: string; planning: ReviewPlanningSource; batches: ReviewRetryBatches };

export class ReviewCycleService {
  constructor(private readonly deps: ReviewCycleServiceDeps) {}

  async get(input: { taskId: string }): Promise<ReviewGetView> {
    const [latest, set, sessions, facts] = await Promise.all([this.deps.cycles.findLatest(input.taskId), this.deps.taskSets.load(input.taskId), this.deps.sessions.sessionsOf(input.taskId), this.deps.planning.reviewFacts(input.taskId)]);
    const [cycle, agents] = await Promise.all([latest ? this.deps.cycles.view(latest.id) : Promise.resolve(null), this.agents()]);
    const tasks = set?.problem === null ? set.tasks : [];
    return { cycle, defaults: reviewDefaults(latest, cycle?.fixes), tasks: { total: tasks.length, completed: tasks.filter((task) => task.status === "completed").length }, activeSessions: sessions.filter((session) => isActiveSession(session.status)).length, agents, basis: latest?.basis ?? upcomingBasis(facts), criteria: criteriaView(facts) };
  }

  private async agents() {
    const [running, codex] = await Promise.all([this.deps.catalog.running(), this.deps.catalog.codexStatus()]);
    return publishedAgentAvailability(this.deps.agents, codex, running);
  }

  async start(input: ReviewStartInput): Promise<ReviewCycleView> {
    const existing = await this.deps.cycles.findByRequestKey(input.actorId, input.requestKey);
    if (existing) return this.viewOf(existing.id);
    requireNoExecutionReview(await this.deps.executionReviews.findLatestForTask(input.taskId));
    requireOpenWork(await this.deps.choices.state(input.taskId));
    const target = await resolveReviewTarget({ planning: this.deps.planning, taskSets: this.deps.taskSets }, { taskId: input.taskId, partial: input.partial, withoutCriteria: input.withoutCriteria ?? false });
    const [open, sessions] = await Promise.all([this.deps.cycles.findOpen(input.taskId), this.deps.sessions.sessionsOf(input.taskId)]);
    requireNoActiveCycle(open);
    requireNoOpenSessions(sessions.filter((session) => isActiveSession(session.status)).length, input.allowOpenSessions);
    await requireReviewChoices({ guard: this.deps.guard, agents: this.deps.agents, catalog: this.deps.catalog, taskId: input.taskId, choices: [{ choice: input.reviewer }, { choice: input.fixes.default, type: "Padrão" }, ...input.fixes.byType.map(({ type, choice }) => ({ choice, type }))] });
    await this.deps.guard.assertServiceRunning();
    const project = await this.deps.projects.findById(input.projectId);
    if (!project) throw new TaskError("project_unavailable");
    await this.deps.guard.requireCheckout({ userId: input.actorId, projectId: input.projectId, repository: repositoryOf(project) });
    await this.deps.guard.assertSkills();
    const created = await this.createCycle(input, target);
    return this.viewOf(created.id);
  }

  async request(input: ReviewRequestInput): Promise<ReviewCycleView> {
    const validate = (taskId: string, choice: AgentChoice) => requireReviewChoices({ guard: this.deps.guard, agents: this.deps.agents, catalog: this.deps.catalog, taskId, choices: [{ choice }] });
    const updated = await requestReviewCycleAction({ cycles: this.deps.cycles, batches: this.deps.batches, validate }, input);
    return this.viewOf(updated.id);
  }

  private async createCycle(input: ReviewStartInput, target: ReviewTarget) {
    const cycle: NewReviewCycle = { taskId: input.taskId, projectId: input.projectId, hostId: this.deps.hostId, startedBy: input.actorId, requestKey: input.requestKey, reviewer: input.reviewer, executor: input.fixes.default, fixes: input.fixes, tasksFolder: target.folder, partial: input.partial, basis: target.basis, criteriaId: target.criteriaId };
    try {
      return await this.deps.cycles.create(cycle);
    } catch (error) {
      const existing = await this.deps.cycles.findByRequestKey(input.actorId, input.requestKey);
      if (existing) return existing;
      if (constraintName(error) === "task_review_cycles_task_active_unique") {
        try { requireNoActiveCycle(await this.deps.cycles.findOpen(input.taskId)); } catch (conflict) { throw new TaskError(conflict instanceof TaskError ? conflict.reason : "review_cycle_active", undefined, error); }
        throw new TaskError("review_cycle_active", undefined, error);
      }
      if (constraintName(error) === "task_review_cycles_started_by_request_key_unique" && await this.deps.cycles.findByRequestKey(input.actorId, input.requestKey, "qa")) throw new TaskError("request_key_reused", undefined, error);
      throw error;
    }
  }

  private async viewOf(cycleId: string) {
    const view = await this.deps.cycles.view(cycleId);
    if (!view) throw new TaskError("task_unavailable");
    return view;
  }
}

function constraintName(error: unknown) {
  if (typeof error !== "object" || error === null) return null;
  const candidate = error as { constraint_name?: unknown; cause?: { constraint_name?: unknown } };
  const name = candidate.cause?.constraint_name ?? candidate.constraint_name;
  return typeof name === "string" ? name : null;
}

function criteriaView(facts: Awaited<ReturnType<ReviewPlanningSource["reviewFacts"]>>) {
  const criteria = facts?.approvedCriteria;
  return criteria ? { path: criteria.path, approvedBy: criteria.approvedBy, approvedAt: criteria.approvedAt?.toISOString() ?? null } : null;
}
