import type { MapSnapshot, MapEntity, MapConnection } from "../../application-map/mapTypes";

export function findMapItem(snapshot: MapSnapshot, kind: "entity" | "connection", itemId: string): MapEntity | MapConnection | null {
  const item = kind === "entity" ? snapshot.entities.find((entity) => entity.id === itemId) : snapshot.connections.find((connection) => connection.id === itemId);
  return item && !item.removedAt ? item : null;
}

export function hasActiveItems(snapshot: MapSnapshot) { return snapshot.entities.some((entity) => !entity.removedAt); }
export function initialOperation(item: MapEntity | MapConnection) { return "state" in item && item.state === "planned" ? "create" as const : "change" as const; }
