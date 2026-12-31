import type { RefusedChange } from "./planMapChanges";
import type { MapEntity, MapSnapshot } from "./mapTypes";
import { ACTIVE_CONNECTION_LIMIT, ACTIVE_ENTITY_LIMIT } from "./mapLimits";

export function restorableItems(snapshot: MapSnapshot, group: string[]): { restored: string[]; refused: RefusedChange[] } {
  const requested = new Set(group);
  const entities = new Map(snapshot.entities.map((entity) => [entity.id, entity]));
  const restored: string[] = [];
  const refused: RefusedChange[] = [];
  const decisions = new Map<string, boolean>();
  let entityCount = snapshot.entities.filter((item) => item.removedAt === null).length;
  function restoreEntity(entity: MapEntity): boolean {
    if (entity.removedAt === null) return true;
    if (!requested.has(entity.id)) return false;
    if (decisions.has(entity.id)) return decisions.get(entity.id)!;
    decisions.set(entity.id, false);
    const parent = entity.parentId ? entities.get(entity.parentId) : null;
    if (entity.parentId && (!parent || !restoreEntity(parent))) {
      refused.push({ label: entity.name, reason: `Traga ${parent?.name ?? entity.parentId} de volta antes desta entidade.` });
      return false;
    }
    if (entityCount >= ACTIVE_ENTITY_LIMIT) {
      refused.push({ label: entity.name, reason: "O mapa atingiu o limite de 300 entidades ativas." });
      return false;
    }
    entityCount++; decisions.set(entity.id, true); restored.push(entity.id);
    return true;
  }
  for (const entity of snapshot.entities) if (requested.has(entity.id) && entity.removedAt !== null) restoreEntity(entity);
  restoreConnections({ snapshot, requested, entities, restored, refused, restoreEntity });
  return { restored, refused };
}

function restoreConnections(input: { snapshot: MapSnapshot; requested: Set<string>; entities: Map<string, MapEntity>; restored: string[]; refused: RefusedChange[]; restoreEntity: (entity: MapEntity) => boolean }) {
  const { snapshot, requested, entities, restored, refused, restoreEntity } = input;
  let connectionCount = snapshot.connections.filter((item) => item.removedAt === null).length;
  for (const connection of snapshot.connections) {
    if (!requested.has(connection.id) || connection.removedAt === null) continue;
    const source = entities.get(connection.sourceId);
    const target = entities.get(connection.targetId);
    const label = `${source?.name ?? connection.sourceId} → ${target?.name ?? connection.targetId}`;
    const missing = [source, target].find((entity) => !entity || !restoreEntity(entity));
    if (!source || !target || missing) { refused.push({ label, reason: `Traga ${missing?.name ?? (!source ? connection.sourceId : connection.targetId)} de volta antes desta conexão.` }); continue; }
    if (connectionCount >= ACTIVE_CONNECTION_LIMIT) { refused.push({ label, reason: "O mapa atingiu o limite de 600 conexões ativas." }); continue; }
    connectionCount++; restored.push(connection.id);
  }
}
