import type { ReviewCycleState } from "../review/reviewCycleTypes";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";

export type PublicationBlockReason = "work_closed" | "publishing" | "session_busy" | "review_not_approved" | "no_issue";
export type EligibilityInput = { hasIssue: boolean; workClosed: boolean; publishing: boolean; sessionBusy: boolean; latestCycle: { state: ReviewCycleState; partial: boolean } | null };
const APPROVED_STATES: readonly ReviewCycleState[] = ["approved", "accepted"];
const BUSY_SESSION_STATES: readonly TerminalSessionStatus[] = ["opening", "running", "unconfirmed", "asking"];

export function publicationBlockReason(input: EligibilityInput): PublicationBlockReason | null {
  if (!input.hasIssue) return "no_issue";
  if (input.workClosed) return "work_closed";
  if (input.publishing) return "publishing";
  if (input.sessionBusy) return "session_busy";
  if (!input.latestCycle || !APPROVED_STATES.includes(input.latestCycle.state)) return "review_not_approved";
  return null;
}

export function isSessionBusy(status: TerminalSessionStatus): boolean {
  return BUSY_SESSION_STATES.includes(status);
}
