import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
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
