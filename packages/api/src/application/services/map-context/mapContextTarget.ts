import type { MapConnection, MapEntity } from "../../application-map/mapTypes";
import type { MapContextConnection, MapContextGuide, MapContextTarget } from "./mapContextTypes";

const OPERATION_LABELS = { create: "Criar", change: "Alterar", remove: "Remover", investigate: "Investigar" } as const;
const ITEM_TYPES = { frontend: "Frontend", backend: "Backend", database: "Banco de dados", worker: "Worker", queue: "Fila", external_service: "Serviço externo" } as const;
const CONNECTION_TYPES = { calls: "chama", reads: "lê", writes: "grava", publishes: "publica", consumes: "consome", depends_on: "depende de" } as const;
const ENTITY_STATES = { planned: "Planejado", identified: "Identificado", inferred: "Inferido", divergent: "Divergente" } as const;

const MISSING_MARK = "(não encontrado nesta pasta)";

export function mapContextTarget(target: MapContextTarget, missing: ReadonlySet<string>) {
  const lines = [`## ${target.number}. ${targetName(target.item, target.connections)} — ${OPERATION_LABELS[target.operation]}`, `Intenção: ${field(target.intent)}`, `Lugar: ${target.place.map(field).join(" · ")} · Mapa na revisão ${target.revision}${target.changed ? " · o item mudou depois desta revisão" : ""}`];
  if (isEntity(target.item)) lines.push(entityDetails(target.item, target.files));
  else lines.push(connectionDetails(target.item));
  if (isEntity(target.item) && target.connections.length) lines.push("Conexões diretas:", ...target.connections.map((item) => connectionLine(item, target.includeNeighborResponsibilities !== false)));
  if (target.omittedConnections) lines.push(omittedConnectionLine(target.omittedConnections));
  if (target.guides.length) lines.push("Siga, se existirem na pasta:", ...target.guides.map((guide) => guideLine(guide, missing.has(guide.path))));
  return lines.join("\n");
}

function entityDetails(entity: MapEntity, files: MapEntity["codeRefs"]) {
  const proof = entity.state === "identified" ? "arquivos conferidos no código lido" : "sem prova no código";
  const details = [`Estado: ${ENTITY_STATES[entity.state]} (${proof})`, `Responsabilidade: ${field(entity.responsibility ?? "não informada")} · Tecnologia: ${field(entity.technology ?? "não informada")}`];
  if (files.length) details.push(`Arquivos: ${files.map((file) => field(file.symbol ? `${file.path} (${file.symbol})` : file.path)).join(", ")}`);
  return details.join("\n");
}

function connectionLine(item: MapContextConnection, includeResponsibility: boolean) {
  const { connection, target } = item;
  const responsibility = includeResponsibility ? ` · Responsabilidade: ${field(target.responsibility ?? "não informada")}` : "";
  return `- ${CONNECTION_TYPES[connection.type]} ${item.relativeDirection === "incoming" ? "←" : "→"} ${field(target.name)} (${ITEM_TYPES[target.type]}, ${ENTITY_STATES[target.state]}) · ${field(connection.protocol ?? "protocolo não informado")}${responsibility}`;
}

function connectionDetails(connection: MapConnection) {
  return `Conexão: ${CONNECTION_TYPES[connection.type]} · ${connection.direction === "both" ? "bidirecional" : "direta"} · ${field(connection.protocol ?? "protocolo não informado")} · Evidência: ${field(connection.evidence ?? "não informada")}`;
}

function guideLine(guide: MapContextGuide, isMissing: boolean) {
  const primary = isMissing ? `${field(guide.path)} ${MISSING_MARK}` : field(guide.path);
  const paths = [primary, ...guide.otherPaths.map(field)].join(" ou ");
  return `- ${guide.kind} ${field(guide.name)}: ${paths}`;
}

function omittedConnectionLine(count: number) {
  return `- ${count} ${count === 1 ? "conexão não mostrada" : "conexões não mostradas"}`;
}

function targetName(item: MapEntity | MapConnection, connections: MapContextConnection[]) {
  if (isEntity(item)) return `${field(item.name)} (${ITEM_TYPES[item.type]})`;
  const endpoints = connections.find(({ connection }) => connection.id === item.id);
  return endpoints ? `${field(endpoints.source.name)} → ${field(endpoints.target.name)} (${CONNECTION_TYPES[item.type]})` : `Conexão ${item.id}`;
}

function isEntity(item: MapEntity | MapConnection): item is MapEntity {
  return "name" in item;
}

function field(value: string) {
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
}
