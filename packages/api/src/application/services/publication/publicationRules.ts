import type { ExecutionReviewState } from "../../database/dao/executionReviewDao";
import type { ReviewCycleState } from "../review/reviewCycleTypes";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";

export type PublicationBlockReason = "work_closed" | "publishing" | "session_busy" | "review_not_approved" | "execution_review_pending" | "no_issue";
export type EligibilityInput = { hasIssue: boolean; workClosed: boolean; publishing: boolean; sessionBusy: boolean; latestCycle: { state: ReviewCycleState; partial: boolean } | null; executionReview: { state: ExecutionReviewState } | null };
const PUBLISHABLE_STATES: readonly ReviewCycleState[] = ["accepted"];
const PUBLISHABLE_EXECUTION_REVIEW_STATES: readonly ExecutionReviewState[] = ["approved", "accepted"];
const BUSY_SESSION_STATES: readonly TerminalSessionStatus[] = ["opening", "running", "unconfirmed"];

export function publicationBlockReason(input: EligibilityInput): PublicationBlockReason | null {
  if (!input.hasIssue) return "no_issue";
  if (input.workClosed) return "work_closed";
  if (input.publishing) return "publishing";
  const reviewReason = reviewBlockReason(input);
  if (reviewReason) return reviewReason;
  if (input.sessionBusy) return "session_busy";
  return null;
}

function reviewBlockReason(input: EligibilityInput): PublicationBlockReason | null {
  if (input.executionReview) return PUBLISHABLE_EXECUTION_REVIEW_STATES.includes(input.executionReview.state) ? null : "execution_review_pending";
  if (!input.latestCycle || !PUBLISHABLE_STATES.includes(input.latestCycle.state)) return "review_not_approved";
  return null;
}

export function isSessionBusy(status: TerminalSessionStatus): boolean {
  return BUSY_SESSION_STATES.includes(status);
}
