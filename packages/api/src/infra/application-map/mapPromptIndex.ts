import type { MapSnapshot } from "../../application/application-map/mapTypes";
import type { ReadReference } from "../../application/application-map/mapReferences";

export const REMOVED_LIMIT = 50;

export function mapPromptIndex(snapshot: MapSnapshot, recentRemovedIds: Set<string>): ReadReference[] {
  const entities = snapshot.entities.filter((item) => item.removedAt === null).sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
  const connections = snapshot.connections.filter((item) => item.removedAt === null).sort((left, right) => left.id.localeCompare(right.id));
  const removed = [...snapshot.entities.filter((item) => item.removedAt !== null), ...snapshot.connections.filter((item) => item.removedAt !== null)].filter((item) => recentRemovedIds.has(item.id)).sort((left, right) => new Date(right.removedAt!).getTime() - new Date(left.removedAt!).getTime() || left.id.localeCompare(right.id)).slice(0, REMOVED_LIMIT);
  return [...entities.map((item, index) => ({ alias: `e${index + 1}`, kind: "entity" as const, id: item.id, version: item.version })), ...connections.map((item, index) => ({ alias: `c${index + 1}`, kind: "connection" as const, id: item.id, version: item.version })), ...removed.map((item, index) => ({ alias: `r${index + 1}`, kind: "name" in item ? "entity" as const : "connection" as const, id: item.id, version: item.version }))];
}

export function describeMapIndex(snapshot: MapSnapshot, references: ReadReference[]) {
  const aliases = new Map(references.map((reference) => [reference.id, reference.alias]));
  const entities = new Map(snapshot.entities.map((entity) => [entity.id, entity]));
  const connections = new Map(snapshot.connections.map((connection) => [connection.id, connection]));
  return references.map((reference) => {
    const entity = entities.get(reference.id);
    if (entity) return { ...reference, name: entity.name, type: entity.type, parent: entity.parentId ? aliases.get(entity.parentId) ?? null : null };
    const connection = connections.get(reference.id);
    if (!connection) return reference;
    const source = aliases.get(connection.sourceId) ?? null;
    const target = aliases.get(connection.targetId) ?? null;
    const name = `${entities.get(connection.sourceId)?.name ?? connection.sourceId} → ${entities.get(connection.targetId)?.name ?? connection.targetId}`;
    return { ...reference, name, type: connection.type, source, target };
  });
}
