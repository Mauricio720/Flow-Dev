import type { MapConnection, MapEntity, MapSnapshot } from "./mapTypes";

export type MapRevisionState = { number: number; itemKind: "entity" | "connection"; itemId: string; before: MapEntity | MapConnection | null; after: MapEntity | MapConnection | null };
export type MapAtRevisionInput = { snapshot: MapSnapshot; revisions: MapRevisionState[]; revision: number };
type RestoredState = { entities: Map<string, MapEntity>; connections: Map<string, MapConnection>; changedIds: Set<string>; absentIds: Set<string> };

export function mapAtRevision({ snapshot, revisions, revision }: MapAtRevisionInput) {
  const entities = new Map(snapshot.entities.map((entity) => [entity.id, entity]));
  const connections = new Map(snapshot.connections.map((connection) => [connection.id, connection]));
  const laterRevisions = new Map<string, MapRevisionState[]>();
  for (const item of revisions.filter((entry) => entry.number > revision).sort((left, right) => left.number - right.number)) {
    const key = `${item.itemKind}:${item.itemId}`;
    laterRevisions.set(key, [...(laterRevisions.get(key) ?? []), item]);
  }
  const state: RestoredState = { entities, connections, changedIds: new Set(), absentIds: new Set() };
  for (const entries of laterRevisions.values()) setPreviousState(entries[0]!, state);
  return state;
}

function setPreviousState(revision: MapRevisionState, state: RestoredState) {
  const previous = revision.before ?? revision.after;
  state.changedIds.add(revision.itemId);
  if (!revision.before) state.absentIds.add(revision.itemId);
  const items = (revision.itemKind === "entity" ? state.entities : state.connections) as Map<string, MapEntity | MapConnection>;
  if (previous) items.set(revision.itemId, previous);
  else items.delete(revision.itemId);
}
