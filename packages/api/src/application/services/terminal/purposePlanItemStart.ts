import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { ItemStart, ResolvedPurpose } from "../../terminal/sessionPurposeInput";
import { TaskError } from "../tasks/taskErrors";
import type { LoadedItem } from "./purposePlanItem";

const INTERRUPTED_STATUS = "interrupted";
const PLAN_ITEM_PURPOSE = "plan_item";

type StartInput = { choice: AgentChoice; force: boolean };

function sameChoice(left: AgentChoice, right: AgentChoice) {
  return left.agent === right.agent && left.model === right.model && left.effort === right.effort;
}

function replacedSessionOf({ item }: LoadedItem) {
  const latest = item.latestSession;
  return latest?.status === INTERRUPTED_STATUS ? latest.id : undefined;
}

export function requireChoiceAllowed(loaded: LoadedItem, choice: AgentChoice | undefined) {
  if (choice && !loaded.item.started) throw new TaskError("choice_invalid");
}

export function planItemStart(loaded: LoadedItem, { choice, force }: StartInput): ResolvedPurpose {
  const { item, readiness } = loaded;
  const blocked = readiness.blockedBy.length > 0 || readiness.waitingSessions.length > 0;
  if (blocked && !force) throw new TaskError("plan_item_blocked");
  const replacesSessionId = replacedSessionOf(loaded);
  const itemStart: ItemStart = { itemId: item.id, force: blocked, ...(sameChoice(choice, item.choice) ? {} : { choice }), ...(replacesSessionId ? { replacesSessionId } : {}) };
  return { columns: { purpose: PLAN_ITEM_PURPOSE, planItemId: item.id, ...choice }, itemStart };
}
