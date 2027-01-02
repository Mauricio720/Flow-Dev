import { pause, type AutomationDecision } from "./automationDecisionTypes";
import { mapFailedReason, mapPendingReason } from "./automationPauseReasons";
import type { AutomationSituation } from "./automationSituationTypes";

export function mapSettled(situation: AutomationSituation) {
  const state = situation.mapReconciliation?.state;
  return !state || state === "settled" || state === "not_required";
}

export function decideMapGate(situation: AutomationSituation): AutomationDecision | null {
  const map = situation.mapReconciliation;
  if (!map || mapSettled(situation) || situation.publication?.state === "publishing") return null;
  if (map.state === "preparing") return { kind: "wait" };
  const reason = map.state === "failed" ? mapFailedReason(map.reason) : mapPendingReason(map.pendingTargets);
  return pause("publication", "map_pending", reason);
}
