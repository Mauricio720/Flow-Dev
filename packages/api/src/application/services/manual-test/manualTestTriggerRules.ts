import type { ManualTestSessionCandidate } from "../../database/dao/manualTestTriggerDao";

const PLAN_ITEM_PURPOSE = "plan_item";
const ROUTE_PURPOSE = "route";
const DIRECT_EXECUTION_ROUTE = "direct_execution";

export function isTaskCompletionCandidate(candidate: ManualTestSessionCandidate) {
  return candidate.purpose === PLAN_ITEM_PURPOSE;
}

export function isDirectExecutionCandidate(candidate: ManualTestSessionCandidate) {
  return candidate.purpose === ROUTE_PURPOSE && candidate.route === DIRECT_EXECUTION_ROUTE;
}

export function isUsableOrigin(candidate: ManualTestSessionCandidate) {
  return candidate.agent.length > 0 && candidate.model !== null && candidate.effort !== null;
}

export function isSessionTrigger(candidate: ManualTestSessionCandidate) {
  return isTaskCompletionCandidate(candidate) || isDirectExecutionCandidate(candidate);
}
