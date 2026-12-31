import { referenceIndex } from "./planReferences";
import { createEntity, updateEntity } from "./planEntityOperations";
import { createConnection, updateConnection } from "./planConnectionOperations";
import { changeRemoval, processRemovals, processRestores } from "./planRemovalOperations";
import type { Operation } from "./mapOperations";
import type { PlanInput, PlanState } from "./planMapState";
export type { PlannedChange, RefusedChange, MapPlan } from "./planMapState";

export function planMapChanges(input: PlanInput) {
  const names = new Map(input.snapshot.entities.map((item) => [item.id, item.name]));
  const labels = new Map(input.references.map((reference) => [reference.alias, names.get(reference.id) ?? reference.alias]));
  for (const operation of input.operations) if (operation.op === "create_entity") labels.set(operation.ref, operation.fields.name || operation.ref);
  const state: PlanState = { input, entities: [...input.snapshot.entities], connections: [...input.snapshot.connections], refs: referenceIndex(input.references), created: new Map(), labels, changes: [], removalTargets: [], restoreTargets: [], refused: [] };
  for (const operation of input.operations) applyOperation(state, operation);
  processRemovals(state);
  processRestores(state);
  return { changes: state.changes, removalTargets: state.removalTargets, restoreTargets: state.restoreTargets, refused: state.refused };
}

function applyOperation(state: PlanState, operation: Operation) {
  if (operation.op === "create_entity") return createEntity(state, operation);
  if (operation.op === "update_entity") return updateEntity(state, operation);
  if (operation.op === "create_connection") return createConnection(state, operation);
  if (operation.op === "update_connection") return updateConnection(state, operation);
  return changeRemoval(state, operation);
}
