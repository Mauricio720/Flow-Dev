import type { ExecutionReviewState, ExecutionReviewVerdict } from "../../database/dao/executionReviewDao";

export type ReviewCounts = { fulfilled: number; pending: number; blocked: number };
export type VerdictStep = { state: ExecutionReviewState; action: "close" | "fix" | "block" };

const TRANSITIONS: Record<ExecutionReviewState, readonly ExecutionReviewState[]> = {
  implementing: ["reviewing"],
  fixing: ["reviewing"],
  reviewing: ["approved", "fixing", "blocked"],
  blocked: ["fixing", "accepted"],
  approved: [],
  accepted: [],
};
const VERDICT_STEPS: Record<ExecutionReviewVerdict, VerdictStep> = {
  approved: { state: "approved", action: "close" },
  pending: { state: "fixing", action: "fix" },
  blocked: { state: "blocked", action: "block" },
};

export function canTransition(from: ExecutionReviewState | null, to: ExecutionReviewState): boolean {
  if (from === null) return to === "implementing";
  return TRANSITIONS[from].includes(to);
}

export function verdictFromCounts(counts: ReviewCounts): ExecutionReviewVerdict {
  if (counts.blocked > 0) return "blocked";
  if (counts.pending > 0) return "pending";
  return "approved";
}

export function nextStepForVerdict(verdict: ExecutionReviewVerdict, roundLimitReached = false): VerdictStep {
  if (verdict === "pending" && roundLimitReached) return { state: "blocked", action: "block" };
  return VERDICT_STEPS[verdict];
}

export function isFinalState(state: ExecutionReviewState): boolean {
  return TRANSITIONS[state].length === 0;
}
