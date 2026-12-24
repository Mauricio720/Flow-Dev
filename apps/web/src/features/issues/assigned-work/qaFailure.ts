import { fieldErrorsOf } from "@/lib/tasks/taskFailure";
import { QA_ACTIVE_MESSAGE, QA_CHANGED_MESSAGE, QA_GATE_CLOSED_MESSAGE, QA_REGRESSION_ACTIVE_MESSAGE, QA_REVIEW_ACTIVE_MESSAGE } from "./qaCopy";
import { reviewReasonOf } from "./reviewFailure";

const QA_CHANGED_REASON = "qa_cycle_changed";
const SESSIONS_OPEN_REASON = "qa_sessions_open";
const REASON_MESSAGE = new Map([
  [QA_CHANGED_REASON, QA_CHANGED_MESSAGE],
  ["qa_cycle_active", QA_ACTIVE_MESSAGE],
  ["review_cycle_active", QA_REVIEW_ACTIVE_MESSAGE],
  ["qa_gate_closed", QA_GATE_CLOSED_MESSAGE],
  ["regression_cycle_active", QA_REGRESSION_ACTIVE_MESSAGE],
]);

export function qaSessionsOpenCount(error: unknown): number | null {
  if (reviewReasonOf(error) !== SESSIONS_OPEN_REASON) return null;
  return Number(fieldErrorsOf(error).count ?? 0);
}

export function qaFailureMessage(error: unknown, fallback: string): string {
  const reason = reviewReasonOf(error);
  return (reason && REASON_MESSAGE.get(reason)) || fallback;
}

export const isQaChanged = (error: unknown) => reviewReasonOf(error) === QA_CHANGED_REASON;
