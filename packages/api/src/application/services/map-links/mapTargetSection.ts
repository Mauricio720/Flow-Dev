import type { LinkedTarget, MapOperation, MapTarget } from "./mapTargetContracts";

const OPERATION_LABELS: Record<MapOperation, string> = { create: "Criar", change: "Alterar", remove: "Remover", investigate: "Investigar" };
const TYPE_LABELS: Record<string, string> = { frontend: "Frontend", backend: "Backend", database: "Banco de dados", worker: "Worker", queue: "Fila", external_service: "Serviço externo", calls: "Chama", reads: "Lê", writes: "Grava", publishes: "Publica", consumes: "Consome", depends_on: "Depende de" };

export function renderMapTargetsSection(targets: MapTarget[]) {
  const linkedTargets = targets.filter(isLinkedTarget);
  if (!linkedTargets.length) return "";
  return `## Alvos no mapa\n\n${linkedTargets.map(renderTarget).join("\n")}`;
}

function isLinkedTarget(target: MapTarget): target is LinkedTarget { return target.kind !== "new_entity"; }
function renderTarget(target: LinkedTarget) {
  return `- **${OPERATION_LABELS[target.operation]}** ${inlineCode(target.name)} (${TYPE_LABELS[target.type] ?? target.type}): ${inlineCode(target.intent)}`;
}

function inlineCode(value: string) {
  const normalized = value.replace(/[\r\n]+/g, " ");
  const longestRun = Math.max(0, ...Array.from(normalized.matchAll(/`+/g), ([run]) => run.length));
  const delimiter = "`".repeat(longestRun + 1);
  const padding = normalized.startsWith("`") || normalized.endsWith("`") ? " " : "";
  return `${delimiter}${padding}${normalized}${padding}${delimiter}`;
}
