export type MapReconciliationState = "not_required" | "preparing" | "pending" | "failed" | "settled";
export type MapReconciliationSituation = { state: MapReconciliationState; pendingTargets: number; reason?: string | null };
export type ReconciliationSituationInput = {
  required: boolean;
  concluded: boolean;
  activeRun: boolean;
  failedRun: boolean;
  targetCount: number;
  decidedCount: number;
};
