import type { MapConnection, MapView } from "./mapContract";

export function entityName(map: MapView, entityId: string) {
  return map.entities.find((entity) => entity.id === entityId)?.name ?? entityId;
}

export function connectionName(map: MapView, connection: Pick<MapConnection, "sourceId" | "targetId">) {
  return `${entityName(map, connection.sourceId)} → ${entityName(map, connection.targetId)}`;
}

export function findItem(map: MapView, itemId: string) {
  const entity = map.entities.find((item) => item.id === itemId && item.removedAt === null);
  const connection = map.connections.find((item) => item.id === itemId && item.removedAt === null);
  return { entity, connection };
}

export function itemName(map: MapView, itemId: string, fallback: string) {
  const entity = map.entities.find((item) => item.id === itemId);
  const connection = map.connections.find((item) => item.id === itemId);
  if (entity) return entity.name;
  return connection ? connectionName(map, connection) : fallback;
}
