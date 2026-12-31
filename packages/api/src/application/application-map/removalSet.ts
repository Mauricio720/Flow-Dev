import { createHash } from "node:crypto";
import type { MapSnapshot } from "./mapTypes";

export type RemovalItem = { kind: "entity" | "connection"; id: string; version: number; label: string };
export type RemovalList = { items: RemovalItem[]; listHash: string };

export function removalSet(snapshot: MapSnapshot, entityIds: string[]): RemovalList {
  const entities = new Map(snapshot.entities.filter((item) => item.removedAt === null).map((item) => [item.id, item]));
  const selected = new Set(entityIds.filter((id) => entities.has(id)));
  addDescendants(entities, selected);
  const items: RemovalItem[] = [...selected].map((id) => {
    const entity = entities.get(id)!;
    return { kind: "entity", id, version: entity.version, label: entity.name };
  });
  for (const connection of snapshot.connections) {
    if (connection.removedAt !== null || (!selected.has(connection.sourceId) && !selected.has(connection.targetId))) continue;
    const source = snapshot.entities.find((entity) => entity.id === connection.sourceId)?.name ?? connection.sourceId;
    const target = snapshot.entities.find((entity) => entity.id === connection.targetId)?.name ?? connection.targetId;
    items.push({ kind: "connection", id: connection.id, version: connection.version, label: `${source} → ${target}` });
  }
  items.sort((left, right) => left.kind.localeCompare(right.kind) || left.id.localeCompare(right.id));
  return { items, listHash: createHash("sha256").update(items.map(({ kind, id, version }) => `${kind}:${id}:${version}`).join("\n")).digest("hex") };
}

function addDescendants(entities: Map<string, MapSnapshot["entities"][number]>, selected: Set<string>) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const entity of entities.values()) {
      if (entity.parentId && selected.has(entity.parentId) && !selected.has(entity.id)) {
        selected.add(entity.id);
        changed = true;
      }
    }
  }
}
