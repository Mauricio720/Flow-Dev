export type ReviewCycleState = "reviewing" | "executing" | "caveats" | "failed" | "approved" | "accepted" | "stopped";
export type ReviewCycleKind = "review" | "qa" | "regression";
export type ReviewRole = "review" | "execute";
export type CycleStepRole = ReviewRole | "qa_plan" | "qa" | "regression" | "integrate";
export type ReviewAction = "stop" | "retry" | "accept" | "fix";
export type ReviewStage = "execute" | "aprovada" | "ressalvas" | "review";
export type ReviewVerdict = "approved" | "caveats" | "rejected";
export type ReviewTransition = { state: ReviewCycleState; role: ReviewRole; round: number; verdict: ReviewVerdict | null; ends: boolean };
export type CycleTransition = { state: ReviewCycleState; role: CycleStepRole; round: number; verdict: ReviewVerdict | null; ends: boolean };

export const FINAL_REVIEW_STATES = ["approved", "accepted", "stopped"] as const;

export function isFinalReviewState(state: ReviewCycleState) {
  return FINAL_REVIEW_STATES.includes(state as (typeof FINAL_REVIEW_STATES)[number]);
}
