import type { MapEntity } from "./mapTypes";

export function wouldCreateCycle(entities: MapEntity[], entityId: string, parentId: string | null) {
  if (parentId === null) return false;
  if (entityId === parentId) return true;
  let parent = entities.find((entity) => entity.id === parentId);
  while (parent) {
    if (parent.id === entityId) return true;
    parent = parent.parentId ? entities.find((entity) => entity.id === parent?.parentId) : undefined;
  }
  return false;
}

export function activeEntityCount(entities: MapEntity[]) {
  return entities.filter((entity) => entity.removedAt === null).length;
}
