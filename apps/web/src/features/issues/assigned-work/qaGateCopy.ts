import type { QaGateReason } from "./qaContract";
import { QA_ACTIVE_MESSAGE, QA_GATE_WAITING, QA_REGRESSION_ACTIVE_MESSAGE, QA_REVIEW_ACTIVE_MESSAGE } from "./qaCopy";

const GATE_NOTE: Record<QaGateReason, string> = {
  review_not_approved: QA_GATE_WAITING,
  review_active: QA_REVIEW_ACTIVE_MESSAGE,
  qa_active: QA_ACTIVE_MESSAGE,
  regression_active: QA_REGRESSION_ACTIVE_MESSAGE,
};

export const qaGateNote = (reason: QaGateReason | null) => (reason ? GATE_NOTE[reason] : null);
