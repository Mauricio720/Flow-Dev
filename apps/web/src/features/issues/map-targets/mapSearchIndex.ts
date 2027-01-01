import type { MapConnection, MapEntity, MapView } from "@/features/application-map/mapContract";
import { trailPath } from "./itemPath";
import { targetTypeLabel } from "./targetCopy";
import type { TargetKind } from "./targetModel";

export type MapSearchResult = { kind: TargetKind; itemId: string; name: string; type: string; typeLabel: string; state: string | null; path: string };
export type IndexedItem = { item: MapSearchResult; searchable: string[] };

const cache = new WeakMap<MapView, IndexedItem[]>();

export function normalized(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function chainsOf(entities: Map<string, MapEntity>) {
  const chains = new Map<string, MapEntity[]>();
  function chainOf(entityId: string | null): MapEntity[] {
    const entity = entityId ? entities.get(entityId) : undefined;
    if (!entity) return [];
    const known = chains.get(entity.id);
    if (known) return known;
    const chain = [...chainOf(entity.parentId), entity];
    chains.set(entity.id, chain);
    return chain;
  }
  return chainOf;
}

function sharedLevel(source: MapEntity[], target: MapEntity[]) {
  let shared = 0;
  while (shared < source.length && source[shared]?.id === target[shared]?.id) shared += 1;
  return source.slice(0, shared);
}

function indexed(item: Omit<MapSearchResult, "typeLabel" | "path">, trail: MapEntity[], technology: string | null): IndexedItem {
  const typeLabel = targetTypeLabel(item.kind, item.type);
  return { item: { ...item, typeLabel, path: trailPath(trail) }, searchable: [item.name, typeLabel, technology ?? ""].map(normalized) };
}

function buildIndex(map: MapView) {
  const entities = new Map(map.entities.filter((entity) => entity.removedAt === null).map((entity) => [entity.id, entity]));
  const chainOf = chainsOf(entities);
  const connectionEntry = (connection: MapConnection) => {
    const [source, target] = [chainOf(connection.sourceId), chainOf(connection.targetId)];
    const name = `${entities.get(connection.sourceId)?.name ?? connection.sourceId} → ${entities.get(connection.targetId)?.name ?? connection.targetId}`;
    return indexed({ kind: "connection", itemId: connection.id, name, type: connection.type, state: null }, sharedLevel(source, target), connection.protocol);
  };
  const entityEntries = [...entities.values()].map((entity) => indexed({ kind: "entity", itemId: entity.id, name: entity.name, type: entity.type, state: entity.state }, chainOf(entity.parentId), entity.technology));
  return [...entityEntries, ...map.connections.filter((connection) => connection.removedAt === null).map(connectionEntry)];
}

export function mapSearchIndex(map: MapView) {
  const known = cache.get(map);
  if (known) return known;
  const built = buildIndex(map);
  cache.set(map, built);
  return built;
}
