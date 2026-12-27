import type { ActiveItem } from "./contract";
import type { StageTabState } from "./stageTabs";

const ACTION_STATES: StageTabState[] = ["yours", "failed"];

function asksForAction(item: ActiveItem, viewerId: string) {
  if (item.operatorId !== viewerId) return false;
  return item.blockReason !== null || ACTION_STATES.includes(item.progress.stageState);
}

export function actionFirst(items: ActiveItem[], viewerId: string) {
  const waiting = items.filter((item) => asksForAction(item, viewerId));
  const others = items.filter((item) => !asksForAction(item, viewerId));
  return [...waiting, ...others];
}
