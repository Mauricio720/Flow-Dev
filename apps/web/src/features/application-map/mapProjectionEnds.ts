import type { MapEntity } from "./mapContract";

export type LevelEnd = { figureId: string; inside: boolean; direct: boolean };

export function resolveEnd(entities: Map<string, MapEntity>, levelId: string | null, entityId: string): LevelEnd | null {
  const entity = entities.get(entityId);
  if (!entity) return null;
  const figure = figureInLevel(entities, levelId, entity);
  if (!figure) return { figureId: entityId, inside: false, direct: false };
  return { figureId: figure.id, inside: true, direct: figure.id === entityId };
}

function figureInLevel(entities: Map<string, MapEntity>, levelId: string | null, entity: MapEntity) {
  let current: MapEntity | undefined = entity;
  while (current && current.parentId !== levelId) {
    current = current.parentId ? entities.get(current.parentId) : undefined;
  }
  return current;
}
