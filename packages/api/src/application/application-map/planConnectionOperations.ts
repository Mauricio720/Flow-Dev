import { ACTIVE_CONNECTION_LIMIT } from "./mapLimits";
import { changedReference, resolveTarget } from "./planReferences";
import { itemLabel, targetLabel } from "./planLabels";
import { mergeConnectionFields, normalizeConnectionFields, validateConnectionFields } from "./connectionRules";
import type { MapConnection } from "./mapTypes";
import { refuse, type PlanState } from "./planMapState";
import type { Operation } from "./mapOperations";

type ConnectionCreation = Extract<Operation, { op: "create_connection" }>;

export function createConnection(state: PlanState, operation: ConnectionCreation) {
  const label = `${targetLabel(state, operation.source)} → ${targetLabel(state, operation.target)}`;
  const problem = validateConnectionFields(operation.fields);
  if (problem) return refuse(state, label, problem);
  const sourceId = activeEntityId(state, operation.source);
  const targetId = activeEntityId(state, operation.target);
  if (!sourceId || !targetId) return refuseMissingEnd(state, label, sourceId ? operation.target : operation.source);
  if (sourceId === targetId) return refuse(state, label, "Uma conexão precisa ligar entidades diferentes.");
  if (state.connections.filter((connection) => connection.removedAt === null).length >= ACTIVE_CONNECTION_LIMIT) return refuse(state, label, "O mapa atingiu o limite de 600 conexões ativas.");
  addConnection(state, operation.ref, { id: crypto.randomUUID(), sourceId, targetId, ...normalizeConnectionFields(operation.fields), version: 1, removedAt: null });
}

export function updateConnection(state: PlanState, operation: Extract<Operation, { op: "update_connection" }>) {
  const id = resolveTarget(operation.target, state.refs, state.created);
  const connection = state.connections.find((item) => item.id === id);
  const label = connection ? itemLabel(state, connection) : targetLabel(state, operation.target);
  if (!connection || connection.removedAt !== null) return refuse(state, label, "A conexão não foi encontrada ou está removida.");
  if (changedReference(operation.target, state.refs, connection)) return refuse(state, label, "Outra pessoa mudou este item durante o pedido.");
  const problem = validateConnectionFields(operation.set);
  if (problem) return refuse(state, label, problem);
  const after = mergeConnectionFields(connection, operation.set, operation.clear);
  if (JSON.stringify(connection) === JSON.stringify(after)) return;
  const updated = { ...after, version: connection.version + 1 } as MapConnection;
  state.connections[state.connections.indexOf(connection)] = updated;
  state.changes.push({ kind: "connection", action: "updated", id: connection.id, before: connection, after: updated });
}

function activeEntityId(state: PlanState, target: string) {
  const id = resolveTarget(target, state.refs, state.created);
  return state.entities.some((item) => item.id === id && item.removedAt === null) ? id : null;
}

function refuseMissingEnd(state: PlanState, label: string, missing: string) {
  refuse(state, label, `A conexão depende de referência recusada ou desconhecida: ${targetLabel(state, missing)}.`);
}

function addConnection(state: PlanState, ref: string, connection: MapConnection) {
  state.connections.push(connection);
  state.created.set(ref, connection.id);
  state.changes.push({ kind: "connection", action: "created", id: connection.id, ref, before: null, after: connection });
}
