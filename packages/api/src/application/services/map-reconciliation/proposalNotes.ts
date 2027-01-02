import type { Operation } from "../../application-map/mapOperations";
import { ENTITY_NAME_MAX } from "../../application-map/mapLimits";
import type { OperationScope } from "./proposalOperationScope";

const FIELD_LABELS: Record<string, string> = { type: "tipo", name: "nome", technology: "tecnologia", responsibility: "responsabilidade", state: "estado", codeRefs: "arquivos", parentId: "lugar no mapa", direction: "direção", protocol: "protocolo", evidence: "evidência" };
const WHITESPACE_RUN = /\s+/g;
const CONNECTION_ARROW = " → ";
const ITEM_NAME_MAX = ENTITY_NAME_MAX * 2 + CONNECTION_ARROW.length;

export function outsideNote(citation: { entryAlias: string; operation: Operation }, scope: OperationScope) {
  return `Mudança fora do alcance de "${nameOf(citation.entryAlias, scope)}": ${describeOperation(citation.operation, scope)}.`;
}

export function unbuiltNote(operation: Operation, context: { alias: string; scope: OperationScope }) {
  return `"${nameOf(context.alias, context.scope)}" continua planejada e não foi construída. Proposta não aplicada: ${describeOperation(operation, context.scope)}.`;
}

export function hollowRemovalNote(alias: string, scope: OperationScope) {
  return `A proposta informou a remoção de "${nameOf(alias, scope)}" sem a operação que remove o alvo. Ela não foi aceita.`;
}

function describeOperation(operation: Operation, scope: OperationScope): string {
  if (operation.op === "create_entity") return `criar a entidade "${clean(operation.fields.name || operation.ref)}"`;
  if (operation.op === "create_connection") return `criar a conexão "${nameOf(operation.source, scope)} → ${nameOf(operation.target, scope)}"`;
  const isConnection = scope.snapshot.connections.some((connection) => connection.id === scope.idOf(operation.target));
  const item = `${isConnection ? "a conexão " : ""}"${nameOf(operation.target, scope)}"`;
  if (operation.op === "update_entity" || operation.op === "update_connection") return `alterar ${item}${changedFields(operation)}`;
  return `${operation.op === "remove" ? "remover" : "restaurar"} ${item}`;
}

function changedFields(operation: Extract<Operation, { op: "update_entity" | "update_connection" }>) {
  const set = Object.entries(operation.set).filter(([, value]) => value !== null && value !== undefined).map(([field]) => field);
  const labels = [...new Set([...set, ...operation.clear])].map((field) => FIELD_LABELS[field] ?? field);
  return labels.length ? ` (${labels.join(", ")})` : "";
}

function nameOf(alias: string, scope: OperationScope) {
  const created = scope.newEntities.get(alias);
  if (created !== undefined) return clean(created || alias);
  const id = scope.idOf(alias);
  const entityName = (entityId: string) => scope.snapshot.entities.find((entity) => entity.id === entityId)?.name;
  const connection = scope.snapshot.connections.find((item) => item.id === id);
  if (connection) return clean(`${entityName(connection.sourceId) ?? "?"} → ${entityName(connection.targetId) ?? "?"}`);
  return clean((id ? entityName(id) : undefined) ?? alias);
}

function clean(name: string) {
  return name.replace(WHITESPACE_RUN, " ").trim().slice(0, ITEM_NAME_MAX);
}
