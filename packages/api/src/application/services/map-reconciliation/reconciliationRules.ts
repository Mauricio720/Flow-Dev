import type { MapReconciliationSituation, ReconciliationSituationInput } from "./reconciliationTypes";

export function reconciliationRequired(input: { hasLinks: boolean; lastOpenedAt: Date | null; regressionEndedAt: Date | null }) {
  if (!input.hasLinks) return false;
  if (!input.lastOpenedAt) return true;
  return input.regressionEndedAt !== null && input.regressionEndedAt > input.lastOpenedAt;
}

export function reconciliationSituation(input: ReconciliationSituationInput): MapReconciliationSituation {
  if (!input.required) return { state: "not_required", pendingTargets: 0 };
  if (input.concluded) return { state: "settled", pendingTargets: 0 };
  if (input.activeRun) return { state: "preparing", pendingTargets: Math.max(0, input.targetCount - input.decidedCount) };
  if (input.failedRun) return { state: "failed", pendingTargets: Math.max(0, input.targetCount - input.decidedCount) };
  return { state: "pending", pendingTargets: Math.max(0, input.targetCount - input.decidedCount) };
}
