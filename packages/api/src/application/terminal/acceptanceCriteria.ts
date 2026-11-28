export type CriteriaStatus = "pending" | "approved" | "adjust_requested";
export const PENDING_CRITERIA_STATUS: CriteriaStatus = "pending";
export const APPROVED_CRITERIA_STATUS: CriteriaStatus = "approved";
export type CriteriaState = CriteriaStatus | "expired";
export type CriteriaDecision = "approve" | "adjust";
export type CriteriaAction = "approve" | "adjust";
export type CriteriaDiscardReason = "malformed" | "not_found" | "already_approved" | "not_direct";
export const CRITERIA_ADJUSTMENT_LIMIT = 2000;
export type CriteriaView = {
  id: string;
  path: string;
  version: number;
  markdown: string;
  state: CriteriaState;
  decidedBy: string | null;
  decidedAt: string | null;
  adjustment: string | null;
  proposedAt: string;
};
