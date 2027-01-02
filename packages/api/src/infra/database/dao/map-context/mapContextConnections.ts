import type { mapAtRevision } from "../../../../application/application-map/mapAtRevision";
import type { MapConnection, MapEntity } from "../../../../application/application-map/mapTypes";
import type { MapContextConnection } from "../../../../application/services/map-context/mapContextTypes";

type State = ReturnType<typeof mapAtRevision>;
export type StateAt = (revision: number) => State;
export type ConnectionView = { stateAt: StateAt; linkedAt: Map<string, number> };

export function directConnections(item: MapEntity | MapConnection, state: State, view: ConnectionView): MapContextConnection[] {
  if (!("name" in item)) return ownEnds(item, state);
  const found: MapContextConnection[] = [];
  for (const candidate of state.connections.values()) {
    if (!existsIn(state, candidate.id)) continue;
    const source = state.entities.get(candidate.sourceId);
    const target = state.entities.get(candidate.targetId);
    if (!source || !target) continue;
    if (candidate.sourceId === item.id) found.push({ connection: candidate, source, target, relativeDirection: "outgoing" });
    else if (candidate.targetId === item.id && !shownBySource(candidate, view)) found.push({ connection: candidate, source, target: source, relativeDirection: "incoming" });
  }
  return found;
}

function ownEnds(connection: MapConnection, state: State): MapContextConnection[] {
  const source = state.entities.get(connection.sourceId);
  const target = state.entities.get(connection.targetId);
  return source && target ? [{ connection, source, target }] : [];
}

function existsIn(state: State, connectionId: string) {
  const connection = state.connections.get(connectionId);
  return connection !== undefined && !connection.removedAt && !state.absentIds.has(connectionId);
}

function shownBySource(connection: MapConnection, view: ConnectionView) {
  const revision = view.linkedAt.get(connection.sourceId);
  return revision !== undefined && existsIn(view.stateAt(revision), connection.id);
}
