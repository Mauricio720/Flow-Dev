import type { NewReviewCycle, ReviewCycleDao, ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import { TaskError } from "../tasks/taskErrors";
import type { QaBase } from "./qaStartBase";
import { requireNoCycle } from "./qaStartChecks";
import { requireRegressionAction, requireRegressionChoices, requireStartableRegression, type RegressionStartDeps, type RegressionStartInput } from "./regressionStartChecks";
import { qaRetryAgentChange } from "./qaRetryAgents";
import type { ReviewAction } from "./reviewCycleTypes";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { WorkCodeService } from "../worktrees/workCodeService";
import { DEFAULT_SESSION_CHOICE } from "../../terminal/sessionAgentCatalog";
import { regressionCodeSituation, regressionCycleView } from "./regressionCycleView";
import { qaGateReason } from "./qaStartChecks";

export type RegressionCycleServiceDeps = Omit<RegressionStartDeps, "cycles"> & { cycles: Pick<ReviewCycleDao, "findOpen" | "findLatestByKind" | "findByRequestKey" | "create" | "viewRegression" | "requestAction">; worker: Pick<ReviewCycleWorkerDao, "sessionTurn">; code: Pick<WorkCodeService, "current">; hostId: string };

export type RegressionRequestInput = { taskId: string; cycleId: string; revision: number; action: ReviewAction; runner?: AgentChoice; executor?: AgentChoice; by: string; at: Date };

const ACTIVE_CYCLE_CONSTRAINT = "task_review_cycles_task_active_unique";
const REQUEST_KEY_CONSTRAINT = "task_review_cycles_started_by_request_key_unique";

export class RegressionCycleService {
  constructor(private readonly deps: RegressionCycleServiceDeps) {}

  async get(input: { taskId: string; projectId: string }) {
    const [active, review, executionReview, latest] = await Promise.all([this.deps.cycles.findOpen(input.taskId), this.deps.cycles.findLatestByKind(input.taskId, "review"), this.deps.executionReviews.findLatestForTask(input.taskId), this.deps.cycles.findLatestByKind(input.taskId, "regression")]);
    const reason = qaGateReason({ active, review, executionReview });
    const defaults = latest ? { runner: latest.reviewer, executor: latest.executor } : { runner: DEFAULT_SESSION_CHOICE, executor: DEFAULT_SESSION_CHOICE };
    return { gate: { open: reason === null, reason }, defaults, cycle: latest ? await this.cycleOf(latest) : null };
  }

  private async cycleOf(record: ReviewCycleRecord) {
    const view = await this.deps.cycles.viewRegression(record.id);
    if (!view) return null;
    const [code, needsAnswer] = await Promise.all([regressionCodeSituation(this.deps.code, record), this.needsAnswer(view.step.sessionId)]);
    return regressionCycleView({ view, endedAt: record.endedAt, code, needsAnswer });
  }

  private async needsAnswer(sessionId: string | null) {
    if (!sessionId) return false;
    return (await this.deps.worker.sessionTurn(sessionId))?.pending ?? false;
  }

  async start(input: RegressionStartInput) {
    const existing = await this.findRequested(input);
    if (existing) return { cycleId: existing.id };
    const base = await requireStartableRegression(this.deps, input);
    return this.create(input, base);
  }

  async request(input: RegressionRequestInput) {
    const cycle = await this.deps.cycles.findLatestByKind(input.taskId, "regression");
    if (!cycle || cycle.id !== input.cycleId || cycle.revision !== input.revision) throw new TaskError("regression_cycle_changed");
    await requireRegressionAction(this.deps.code, cycle, input.action);
    const agents = qaRetryAgentChange(cycle, { action: input.action, qa: input.runner, executor: input.executor });
    if (agents) await requireRegressionChoices(this.deps, { taskId: input.taskId, runner: agents.reviewer, executor: agents.executor });
    const updated = await this.deps.cycles.requestAction({ cycleId: cycle.id, revision: input.revision, action: input.action, by: input.by, at: input.at, agents });
    if (!updated) throw new TaskError("regression_cycle_changed");
    return { ok: true as const };
  }

  private findRequested(input: RegressionStartInput) {
    return this.deps.cycles.findByRequestKey(input.actorId, input.requestKey, "regression");
  }

  private async create(input: RegressionStartInput, base: QaBase) {
    const cycle: NewReviewCycle = { taskId: input.taskId, projectId: input.projectId, hostId: this.deps.hostId, startedBy: input.actorId, requestKey: input.requestKey, reviewer: input.runner, executor: input.executor, tasksFolder: base.tasksFolder, partial: false, basis: base.basis, criteriaId: base.criteriaId, kind: "regression", stepRole: "regression" };
    try {
      return { cycleId: (await this.deps.cycles.create(cycle)).id };
    } catch (error) {
      return this.recoverCreate(input, error);
    }
  }

  private async recoverCreate(input: RegressionStartInput, error: unknown) {
    const existing = await this.findRequested(input);
    if (existing) return { cycleId: existing.id };
    const constraint = constraintName(error);
    if (constraint === ACTIVE_CYCLE_CONSTRAINT) requireNoCycle(await this.deps.cycles.findOpen(input.taskId));
    if (constraint === REQUEST_KEY_CONSTRAINT) throw new TaskError("request_key_reused", undefined, error);
    throw error;
  }
}

function constraintName(error: unknown) {
  if (typeof error !== "object" || error === null) return null;
  const candidate = error as { constraint_name?: unknown; cause?: { constraint_name?: unknown } };
  const name = candidate.cause?.constraint_name ?? candidate.constraint_name;
  return typeof name === "string" ? name : null;
}
