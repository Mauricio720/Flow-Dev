import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import type { TerminalOpenGuard } from "../terminal/terminalOpenGuard";
import type { ProjectRecord } from "../../database/dao/projectDao";
import { repositoryOf } from "../projects/localCheckoutService";
import { TaskError, type TaskErrorReason } from "../tasks/taskErrors";
import type { ReviewCycleKind } from "./reviewCycleTypes";

const ACTIVE_CYCLE_ERROR = { review: "review_cycle_active", qa: "qa_cycle_active", regression: "regression_cycle_active" } as const;
const ACTIVE_CYCLE_GATE = { review: "review_active", qa: "qa_active", regression: "regression_active" } as const;

export function requireApprovedReview(review: ReviewCycleRecord | null, gateReason: TaskErrorReason = "qa_gate_closed") {
  if (review && ["approved", "accepted"].includes(review.state)) return review;
  throw new TaskError(gateReason);
}

export function activeCycleError(kind: ReviewCycleKind) {
  return new TaskError(ACTIVE_CYCLE_ERROR[kind]);
}

export function requireNoCycle(cycle: ReviewCycleRecord | null) {
  if (cycle) throw activeCycleError(cycle.kind);
}

export type StageCheckoutDeps = { guard: Pick<TerminalOpenGuard, "assertServiceRunning" | "requireCheckout" | "assertSkills">; projects: { findById(projectId: string): Promise<ProjectRecord | null> } };

export async function requireStageCheckout(deps: StageCheckoutDeps, input: { actorId: string; projectId: string }) {
  await deps.guard.assertServiceRunning();
  const project = await deps.projects.findById(input.projectId);
  if (!project) throw new TaskError("project_unavailable");
  await deps.guard.requireCheckout({ userId: input.actorId, projectId: input.projectId, repository: repositoryOf(project) });
  await deps.guard.assertSkills();
}

export function requireSessionConfirmation(count: number, confirmed: boolean) {
  if (count > 0 && !confirmed) throw new TaskError("qa_sessions_open", { count: String(count) });
}

const FINISHED_EXECUTION_REVIEW_STATES: readonly ExecutionReviewRecord["state"][] = ["approved", "accepted"];

export function isExecutionReviewFinished(review: ExecutionReviewRecord): boolean {
  return FINISHED_EXECUTION_REVIEW_STATES.includes(review.state);
}

export type CycleGateReason = "review_not_approved" | (typeof ACTIVE_CYCLE_GATE)[ReviewCycleKind];

export function qaGateReason(input: { active: ReviewCycleRecord | null; review: ReviewCycleRecord | null; executionReview: ExecutionReviewRecord | null }): CycleGateReason | null {
  if (input.active) return ACTIVE_CYCLE_GATE[input.active.kind];
  if (input.executionReview) return isExecutionReviewFinished(input.executionReview) ? null : "review_not_approved";
  return input.review && ["approved", "accepted"].includes(input.review.state) ? null : "review_not_approved";
}
