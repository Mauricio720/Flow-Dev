import type { MapSnapshot } from "../../application-map/mapTypes";
import { findMapItem, initialOperation } from "./mapItemRules";

export type MapOriginInput = { kind: "entity" | "connection"; itemId: string };
export type MapOrigin = MapOriginInput & { operation: "create" | "change"; baseRevision: number };

export function conversationOrigin(snapshot: MapSnapshot, origin?: MapOriginInput): MapOrigin | null {
  if (!origin) return null;
  const item = findMapItem(snapshot, origin.kind, origin.itemId);
  if (!item) return null;
  return { ...origin, operation: initialOperation(item), baseRevision: snapshot.revision };
}
