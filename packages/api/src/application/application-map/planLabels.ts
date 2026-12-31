import { resolveTarget } from "./planReferences";
import type { PlanState } from "./planMapState";
import type { MapConnection, MapEntity } from "./mapTypes";

export function itemLabel(state: PlanState, item: MapEntity | MapConnection) {
  if ("name" in item) return item.name;
  const name = (id: string) => state.entities.find((entity) => entity.id === id)?.name ?? id;
  return `${name(item.sourceId)} → ${name(item.targetId)}`;
}

export function targetLabel(state: PlanState, target: string) {
  const id = resolveTarget(target, state.refs, state.created);
  const item = state.entities.find((entity) => entity.id === id) ?? state.connections.find((connection) => connection.id === id);
  return item ? itemLabel(state, item) : state.labels.get(target) ?? target;
}
