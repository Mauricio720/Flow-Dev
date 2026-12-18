import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ExecutionReviewRecord } from "../../database/dao/executionReviewDao";
import { TaskError } from "../tasks/taskErrors";

export function requireApprovedReview(review: ReviewCycleRecord | null) {
  if (review && ["approved", "accepted"].includes(review.state)) return review;
  throw new TaskError("qa_gate_closed");
}

export function requireNoCycle(cycle: ReviewCycleRecord | null) {
  if (!cycle) return;
  throw new TaskError(cycle.kind === "qa" ? "qa_cycle_active" : "review_cycle_active");
}

export function requireSessionConfirmation(count: number, confirmed: boolean) {
  if (count > 0 && !confirmed) throw new TaskError("qa_sessions_open", { count: String(count) });
}

const FINISHED_EXECUTION_REVIEW_STATES: readonly ExecutionReviewRecord["state"][] = ["approved", "accepted"];

export function isExecutionReviewFinished(review: ExecutionReviewRecord): boolean {
  return FINISHED_EXECUTION_REVIEW_STATES.includes(review.state);
}

export function qaGateReason(input: { active: ReviewCycleRecord | null; review: ReviewCycleRecord | null; executionReview: ExecutionReviewRecord | null }) {
  if (input.active) return input.active.kind === "qa" ? "qa_active" : "review_active";
  if (input.executionReview) return isExecutionReviewFinished(input.executionReview) ? null : "review_not_approved";
  return input.review && ["approved", "accepted"].includes(input.review.state) ? null : "review_not_approved";
}
