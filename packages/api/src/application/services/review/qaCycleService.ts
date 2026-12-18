import type { NewReviewCycle, ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { ExecutionReviewDao } from "../../database/dao/executionReviewDao";
import type { ProjectRecord } from "../../database/dao/projectDao";
import type { TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { requireOpenWork } from "../worktrees/worktreeRules";
import { isActiveSession } from "../../terminal/terminalSessionStatus";
import { DEFAULT_SESSION_CHOICE, type AgentChoice, type SessionAgent } from "../../terminal/sessionAgentCatalog";
import type { SessionCatalogStatus } from "../terminal/sessionServiceStatus";
import type { TerminalOpenGuard } from "../terminal/terminalOpenGuard";
import { repositoryOf } from "../projects/localCheckoutService";
import { TaskError } from "../tasks/taskErrors";
import { requireReviewChoices } from "./reviewStartChecks";
import { qaGateReason, requireNoCycle, requireSessionConfirmation } from "./qaStartChecks";
import { resolveQaBase, type QaBase } from "./qaStartBase";
import type { ReviewPlanningSource } from "./reviewStartTarget";
import { allowedQaActions } from "./reviewCycleRules";
import { qaRetryAgentChange, type QaRetryChoices } from "./qaRetryAgents";

export type QaStartInput = { taskId: string; projectId: string; actorId: string; requestKey: string; qa: AgentChoice; executor: AgentChoice; confirmOpenSessions: boolean };
export type QaCycleServiceDeps = { cycles: Pick<ReviewCycleDao, "findOpen" | "findLatestByKind" | "findByRequestKey" | "create" | "viewQa" | "requestAction">; executionReviews: Pick<ExecutionReviewDao, "findLatestForTask">; planning: ReviewPlanningSource; sessions: Pick<TerminalExecutionDao, "sessionsOf">; worker?: Pick<ReviewCycleWorkerDao, "sessionTurn">; choices: Pick<WorktreeChoiceDao, "state">; projects: { findById(projectId: string): Promise<ProjectRecord | null> }; guard: Pick<TerminalOpenGuard, "assertServiceRunning" | "requireCheckout" | "assertSkills" | "assertTools">; agents: ReadonlySet<SessionAgent>; catalog: SessionCatalogStatus; hostId: string };

export class QaCycleService {
  constructor(private readonly deps: QaCycleServiceDeps) {}

  async defaults(taskId: string) {
    const latest = await this.deps.cycles.findLatestByKind(taskId, "qa");
    return latest ? { qa: latest.reviewer, executor: latest.executor } : { qa: DEFAULT_SESSION_CHOICE, executor: DEFAULT_SESSION_CHOICE };
  }

  async get(taskId: string) {
    const [active, review, executionReview, latestQa, defaults] = await Promise.all([this.deps.cycles.findOpen(taskId), this.deps.cycles.findLatestByKind(taskId, "review"), this.deps.executionReviews.findLatestForTask(taskId), this.deps.cycles.findLatestByKind(taskId, "qa"), this.defaults(taskId)]);
    const reason = qaGateReason({ active, review, executionReview });
    const view = latestQa ? await this.deps.cycles.viewQa(latestQa.id) : null;
    const cycle = view ? { id: view.id, state: view.state, round: view.round, revision: view.revision, stepRole: view.step.role, qa: view.reviewer, executor: latestQa!.executor, failure: view.failure, stopReason: view.stopReason, sessions: { qa: view.sessions.review, execute: view.sessions.execute }, pending: view.pendingAction !== null, needsAnswer: await this.needsAnswer(view.step.sessionId), rounds: view.rounds.map((round) => ({ number: round.number, verdict: round.verdict, reportPath: round.reportPath, reportVersionId: round.reportVersionId, at: round.at })) } : null;
    return { gate: { open: reason === null, reason }, defaults, cycle };
  }

  async start(input: QaStartInput) {
    const existing = await this.deps.cycles.findByRequestKey(input.actorId, input.requestKey, "qa");
    if (existing) return { cycleId: existing.id };
    requireOpenWork(await this.deps.choices.state(input.taskId));
    const [active, sessions] = await Promise.all([this.deps.cycles.findOpen(input.taskId), this.deps.sessions.sessionsOf(input.taskId)]);
    requireNoCycle(active);
    const base = await resolveQaBase(this.deps, input.taskId);
    requireSessionConfirmation(sessions.filter((session) => isActiveSession(session.status)).length, input.confirmOpenSessions);
    await this.validateChoices(input);
    await this.requireCheckout(input);
    return this.create(input, base);
  }

  async request(input: QaRetryChoices & { taskId: string; cycleId: string; revision: number; by: string; at: Date }) {
    const cycle = await this.deps.cycles.findLatestByKind(input.taskId, "qa");
    if (!cycle || cycle.id !== input.cycleId || cycle.revision !== input.revision) throw new TaskError("qa_cycle_changed");
    if (!allowedQaActions(cycle.state).includes(input.action)) throw new TaskError("review_action_invalid");
    const agents = qaRetryAgentChange(cycle, input);
    if (agents) await this.validateChoices({ taskId: input.taskId, qa: agents.reviewer, executor: agents.executor });
    const updated = await this.deps.cycles.requestAction({ cycleId: cycle.id, revision: input.revision, action: input.action, by: input.by, at: input.at, agents });
    if (!updated) throw new TaskError("qa_cycle_changed");
    return { ok: true as const };
  }

  private async validateChoices(input: Pick<QaStartInput, "taskId" | "qa" | "executor">) {
    await requireReviewChoices({ guard: this.deps.guard, agents: this.deps.agents, catalog: this.deps.catalog, taskId: input.taskId, choices: [{ choice: input.qa }, { choice: input.executor }] });
  }

  private async needsAnswer(sessionId: string | null) {
    if (!sessionId || !this.deps.worker) return false;
    return (await this.deps.worker.sessionTurn(sessionId))?.pending ?? false;
  }

  private async requireCheckout(input: QaStartInput) {
    await this.deps.guard.assertServiceRunning();
    const project = await this.deps.projects.findById(input.projectId);
    if (!project) throw new TaskError("project_unavailable");
    await this.deps.guard.requireCheckout({ userId: input.actorId, projectId: input.projectId, repository: repositoryOf(project) });
    await this.deps.guard.assertSkills();
  }

  private async create(input: QaStartInput, base: QaBase) {
    const cycle: NewReviewCycle = { taskId: input.taskId, projectId: input.projectId, hostId: this.deps.hostId, startedBy: input.actorId, requestKey: input.requestKey, reviewer: input.qa, executor: input.executor, tasksFolder: base.tasksFolder, partial: false, basis: base.basis, criteriaId: base.criteriaId, kind: "qa", stepRole: "qa_plan" };
    try {
      return { cycleId: (await this.deps.cycles.create(cycle)).id };
    } catch (error) {
      const existing = await this.deps.cycles.findByRequestKey(input.actorId, input.requestKey, "qa");
      if (existing) return { cycleId: existing.id };
      if (constraintName(error) === "task_review_cycles_task_active_unique") requireNoCycle(await this.deps.cycles.findOpen(input.taskId));
      throw error;
    }
  }
}

function constraintName(error: unknown) {
  if (typeof error !== "object" || error === null) return null;
  const candidate = error as { constraint_name?: unknown; cause?: { constraint_name?: unknown } };
  const name = candidate.cause?.constraint_name ?? candidate.constraint_name;
  return typeof name === "string" ? name : null;
}
