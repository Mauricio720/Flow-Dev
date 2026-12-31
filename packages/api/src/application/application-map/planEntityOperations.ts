import { ACTIVE_ENTITY_LIMIT } from "./mapLimits";
import { changedReference, resolveTarget } from "./planReferences";
import { mergeEntityFields, validateEntityFields } from "./entityRules";
import { activeEntityCount, entityDepth, wouldCreateCycle } from "./hierarchyRules";
import { targetLabel } from "./planLabels";
import { sameEntity } from "./planChangeFields";
import type { MapEntity } from "./mapTypes";
import { refuse, type PlanState } from "./planMapState";
import type { Operation } from "./mapOperations";

export function createEntity(state: PlanState, operation: Extract<Operation, { op: "create_entity" }>) {
  const { entities, refs, created, changes } = state;
  const problem = validateEntityFields({ ...operation.fields, state: operation.fields.state ?? undefined });
  if (problem) return refuse(state, operation.fields.name || operation.ref, problem);
  if (activeEntityCount(entities) >= ACTIVE_ENTITY_LIMIT) return refuse(state, operation.fields.name, "O mapa atingiu o limite de 300 entidades ativas.");
  const parentId = operation.parent !== null ? resolveTarget(operation.parent, refs, created) : null;
  if (operation.parent !== null && !isActive(state, parentId)) return refuse(state, operation.fields.name, `A entidade de referência ${targetLabel(state, operation.parent)} não foi encontrada.`);
  if (exceedsNestedLevels(state, parentId)) return refuse(state, operation.fields.name, "A leitura inicial vai até o primeiro nível interno do mapa.");
  const entity: MapEntity = { id: crypto.randomUUID(), parentId, ...operation.fields, state: operation.fields.state ?? "planned", version: 1, removedAt: null };
  entities.push(entity);
  created.set(operation.ref, entity.id);
  changes.push({ kind: "entity", action: "created", id: entity.id, ref: operation.ref, before: null, after: entity });
}

export function updateEntity(state: PlanState, operation: Extract<Operation, { op: "update_entity" }>) {
  const id = resolveTarget(operation.target, state.refs, state.created);
  const entity = state.entities.find((item) => item.id === id);
  if (!entity || entity.removedAt !== null) return refuse(state, targetLabel(state, operation.target), "A entidade não foi encontrada ou está removida.");
  if (changedReference(operation.target, state.refs, entity)) return refuse(state, entity.name, "Outra pessoa mudou este item durante o pedido.");
  const problem = validateEntityFields(operation.set);
  if (problem) return refuse(state, entity.name, problem);
  const parent = operation.clear.includes("parentId") ? null : operation.set.parentId;
  const parentId = parent == null ? keptParent(entity, operation.clear) : resolveTarget(parent, state.refs, state.created);
  if (parent != null && !isActive(state, parentId)) return refuse(state, entity.name, `A entidade de referência ${targetLabel(state, parent)} não foi encontrada.`);
  if (wouldCreateCycle(state.entities, entity.id, parentId)) return refuse(state, entity.name, "A mudança criaria um ciclo na hierarquia.");
  replaceEntity(state, entity, { ...entity, ...mergeEntityFields(entity, operation.set, operation.clear), parentId } as MapEntity);
}

function exceedsNestedLevels(state: PlanState, parentId: string | null) {
  const { nestedLevels } = state.input;
  return nestedLevels !== undefined && entityDepth(state.entities, parentId) > nestedLevels;
}

function keptParent(entity: MapEntity, clear: string[]) {
  return clear.includes("parentId") ? null : entity.parentId;
}

function isActive(state: PlanState, id: string | null) {
  return state.entities.some((item) => item.id === id && item.removedAt === null);
}

function replaceEntity(state: PlanState, entity: MapEntity, after: MapEntity) {
  if (sameEntity(entity, after)) return;
  const updated = { ...after, version: entity.version + 1 };
  state.entities[state.entities.indexOf(entity)] = updated;
  state.changes.push({ kind: "entity", action: "updated", id: entity.id, before: entity, after: updated });
}
