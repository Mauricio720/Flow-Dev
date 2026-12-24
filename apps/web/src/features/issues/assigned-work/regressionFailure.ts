import { fieldErrorsOf } from "@/lib/tasks/taskFailure";
import { QA_ACTIVE_MESSAGE, QA_GATE_CLOSED_MESSAGE, QA_REGRESSION_ACTIVE_MESSAGE, QA_REVIEW_ACTIVE_MESSAGE } from "./qaCopy";
import { REGRESSION_CHANGED_MESSAGE } from "./regressionCopy";
import { reviewReasonOf } from "./reviewFailure";

const CHANGED_REASON = "regression_cycle_changed";
const SESSIONS_OPEN_REASON = "qa_sessions_open";
const REASON_MESSAGE = new Map([
  [CHANGED_REASON, REGRESSION_CHANGED_MESSAGE],
  ["regression_cycle_active", QA_REGRESSION_ACTIVE_MESSAGE],
  ["qa_cycle_active", QA_ACTIVE_MESSAGE],
  ["review_cycle_active", QA_REVIEW_ACTIVE_MESSAGE],
  ["regression_gate_closed", QA_GATE_CLOSED_MESSAGE],
]);

export function regressionSessionsOpenCount(error: unknown): number | null {
  if (reviewReasonOf(error) !== SESSIONS_OPEN_REASON) return null;
  return Number(fieldErrorsOf(error).count ?? 0);
}

export function regressionFailureMessage(error: unknown, fallback: string): string {
  const reason = reviewReasonOf(error);
  return (reason && REASON_MESSAGE.get(reason)) || (reason && error instanceof Error ? error.message : fallback);
}

export const isRegressionChanged = (error: unknown) => reviewReasonOf(error) === CHANGED_REASON;
