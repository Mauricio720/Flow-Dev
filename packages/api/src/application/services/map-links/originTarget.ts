import { connectionLabels } from "./connectionLabel";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { MapOrigin } from "./conversationOrigin";
import { findMapItem } from "./mapItemRules";
import type { LinkedTarget } from "./mapTargetContracts";

export function originTarget(input: { snapshot: MapSnapshot; origin: MapOrigin | null; title: string }): LinkedTarget | null {
  if (!input.origin) return null;
  const item = findMapItem(input.snapshot, input.origin.kind, input.origin.itemId);
  if (!item) return null;
  const name = "name" in item ? item.name : connectionLabels(input.snapshot)(item);
  return { kind: input.origin.kind, itemId: item.id, operation: input.origin.operation, intent: input.title, baseRevision: input.origin.baseRevision, name, type: item.type };
}

