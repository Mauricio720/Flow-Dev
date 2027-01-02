import type { ExecutionReviewState } from "../../database/dao/executionReviewDao";
import type { MapReconciliationState } from "../map-reconciliation/reconciliationTypes";
import type { ReviewCycleState } from "../review/reviewCycleTypes";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";

export type PublicationBlockReason = "work_closed" | "publishing" | "session_busy" | "review_not_approved" | "execution_review_pending" | "regression_pending" | "regression_stale" | "regression_unknown" | "map_preparing" | "map_pending" | "map_failed" | "no_issue";
export type RegressionEligibility = { state: ReviewCycleState; code: "current" | "changed" | "unknown" };
export type EligibilityInput = { hasIssue: boolean; workClosed: boolean; publishing: boolean; sessionBusy: boolean; latestCycle: { state: ReviewCycleState; partial: boolean } | null; executionReview: { state: ExecutionReviewState } | null; regression: RegressionEligibility | null; mapReconciliation?: MapReconciliationState };
const PUBLISHABLE_STATES: readonly ReviewCycleState[] = ["accepted"];
const PUBLISHABLE_EXECUTION_REVIEW_STATES: readonly ExecutionReviewState[] = ["approved", "accepted"];
const PUBLISHABLE_REGRESSION_STATES: readonly ReviewCycleState[] = ["approved", "accepted"];
const REGRESSION_CODE_BLOCK: Record<RegressionEligibility["code"], PublicationBlockReason | null> = { current: null, changed: "regression_stale", unknown: "regression_unknown" };
const MAP_BLOCK: Record<MapReconciliationState, PublicationBlockReason | null> = { not_required: null, settled: null, preparing: "map_preparing", pending: "map_pending", failed: "map_failed" };
const BUSY_SESSION_STATES: readonly TerminalSessionStatus[] = ["opening", "running", "unconfirmed"];

export function publicationBlockReason(input: EligibilityInput): PublicationBlockReason | null {
  if (!input.hasIssue) return "no_issue";
  if (input.workClosed) return "work_closed";
  if (input.publishing) return "publishing";
  const stageReason = reviewBlockReason(input) ?? regressionBlockReason(input.regression) ?? MAP_BLOCK[input.mapReconciliation ?? "not_required"];
  if (stageReason) return stageReason;
  if (input.sessionBusy) return "session_busy";
  return null;
}

function reviewBlockReason(input: EligibilityInput): PublicationBlockReason | null {
  if (input.executionReview) return PUBLISHABLE_EXECUTION_REVIEW_STATES.includes(input.executionReview.state) ? null : "execution_review_pending";
  if (!input.latestCycle || !PUBLISHABLE_STATES.includes(input.latestCycle.state)) return "review_not_approved";
  return null;
}

function regressionBlockReason(regression: RegressionEligibility | null): PublicationBlockReason | null {
  if (!regression || !PUBLISHABLE_REGRESSION_STATES.includes(regression.state)) return "regression_pending";
  return REGRESSION_CODE_BLOCK[regression.code];
}

export function isSessionBusy(status: TerminalSessionStatus): boolean {
  return BUSY_SESSION_STATES.includes(status);
}
