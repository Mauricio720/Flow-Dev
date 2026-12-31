import type { MapEntity, MapView } from "./mapContract";
import { activeEntities } from "./mapProjection";

export function levelTrail(map: MapView, levelId: string | null) {
  const entities = activeEntities(map);
  const trail: MapEntity[] = [];
  let current = levelId ? entities.get(levelId) : undefined;
  while (current) {
    trail.unshift(current);
    current = current.parentId ? entities.get(current.parentId) : undefined;
  }
  return trail;
}

export function levelExists(map: MapView, levelId: string | null) {
  return levelId === null || activeEntities(map).has(levelId);
}

function chainOf(map: MapView, entityId: string) {
  return levelTrail(map, entityId).map((entity) => entity.id);
}

export function levelOfItem(map: MapView, itemId: string) {
  const entities = activeEntities(map);
  const entity = entities.get(itemId);
  if (entity) return entity.parentId;
  const connection = map.connections.find((item) => item.id === itemId);
  if (!connection) return null;
  const source = chainOf(map, connection.sourceId);
  const target = chainOf(map, connection.targetId);
  let shared = 0;
  while (shared < source.length && source[shared] === target[shared]) shared += 1;
  if (shared === 0) return null;
  return source[shared - 1]!;
}
