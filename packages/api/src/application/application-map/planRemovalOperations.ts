import { changedReference, resolveTarget } from "./planReferences";
import { restorableItems } from "./restorableItems";
import { itemLabel, targetLabel } from "./planLabels";
import { refuse, type PlanState } from "./planMapState";
import type { Operation } from "./mapOperations";

export function changeRemoval(state: PlanState, operation: Extract<Operation, { op: "remove" | "restore" }>) {
  const id = resolveTarget(operation.target, state.refs, state.created);
  if (!id) return refuse(state, targetLabel(state, operation.target), "A referência não foi encontrada.");
  const item = [...state.entities, ...state.connections].find((value) => value.id === id);
  if (item && changedReference(operation.target, state.refs, item)) return refuse(state, itemLabel(state, item), "Outra pessoa mudou este item durante o pedido.");
  (operation.op === "remove" ? state.removalTargets : state.restoreTargets).push(id);
}

export function processRemovals(state: PlanState) {
  for (const target of new Set(state.removalTargets)) removeTarget(state, target);
}

export function processRestores(state: PlanState) {
  const { entities, connections, changes } = state;
  const result = restorableItems({ ...state.input.snapshot, entities, connections }, restoreGroup(state));
  state.refused.push(...result.refused);
  for (const id of result.restored) {
    const entity = entities.find((item) => item.id === id && item.removedAt !== null);
    const item = entity ?? connections.find((value) => value.id === id && value.removedAt !== null);
    if (!item) continue;
    changes.push({ kind: entity ? "entity" : "connection", action: "restored", id, before: item, after: { ...item, version: item.version + 1, removedAt: null } });
  }
}

function removeTarget(state: PlanState, target: string) {
  const connection = state.connections.find((item) => item.id === target && item.removedAt === null);
  if (connection) {
    const removed = { ...connection, version: connection.version + 1, removedAt: (state.input.now ?? new Date()).toISOString() };
    return void state.changes.push({ kind: "connection", action: "removed", id: connection.id, before: connection, after: removed });
  }
  if (!state.entities.some((item) => item.id === target && item.removedAt === null)) {
    const item = [...state.entities, ...state.connections].find((value) => value.id === target);
    const label = item ? itemLabel(state, item) : [...state.refs.values()].find((reference) => reference.id === target)?.alias ?? target;
    refuse(state, label, "O item não foi encontrado ou já está removido.");
  }
}

function restoreGroup(state: PlanState) {
  const items = [...state.entities, ...state.connections];
  const seeds = items.filter((item) => state.restoreTargets.includes(item.id) && item.removedAt !== null);
  const timestamps = new Set(seeds.map((item) => item.removedAt));
  return items.filter((item) => item.removedAt !== null && timestamps.has(item.removedAt)).map((item) => item.id);
}
