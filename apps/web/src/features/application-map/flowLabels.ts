import type { AriaLabelConfig } from "@xyflow/react";
import type { ConnectionType, EntityState, EntityType, MapConnection, MapEntity } from "./mapContract";

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = { frontend: "Frontend", backend: "Backend", database: "Banco de dados", worker: "Worker", queue: "Fila", external_service: "Serviço externo" };
export const ENTITY_STATE_LABELS: Record<EntityState, string> = { planned: "Planejado", identified: "Identificado", inferred: "Inferido", divergent: "Divergente" };
export const CONNECTION_TYPE_LABELS: Record<ConnectionType, string> = { calls: "chama", reads: "lê", writes: "grava", publishes: "publica", consumes: "consome", depends_on: "depende de" };
export const OUTSIDE_LEVEL = "Fora deste nível";
export const OPEN_ENTITY = "Abrir";
export const GO_TO_LEVEL = "Ir ao nível";
export const ZOOM_IN = "Aproximar";
export const ZOOM_OUT = "Afastar";
export const FIT_VIEW = "Enquadrar tudo";
export const CANVAS_LABEL = "Mapa da arquitetura";

export function figureName(entity: MapEntity) {
  return `${entity.name}, ${ENTITY_TYPE_LABELS[entity.type]}, ${ENTITY_STATE_LABELS[entity.state]}`;
}

export function lineLabel(connections: MapConnection[]) {
  if (connections.length > 1) return `${connections.length} conexões`;
  const [connection] = connections;
  if (!connection) return "";
  return [CONNECTION_TYPE_LABELS[connection.type], connection.protocol].filter(Boolean).join(" · ");
}

export function lineName(input: { source: string; target: string; bothWays: boolean; connections: MapConnection[] }) {
  const ends = input.bothWays ? `${input.source} e ${input.target}, nos dois sentidos` : `${input.source} para ${input.target}`;
  return `${ends}: ${lineLabel(input.connections)}`;
}

export function canvasAriaLabels(readOnly: boolean): Partial<AriaLabelConfig> {
  const hint = readOnly ? "Pressione Enter ou Espaço para selecionar." : "Pressione Enter ou Espaço para selecionar. Com a figura selecionada, as setas a movem e Escape solta a seleção.";
  return {
    "node.a11yDescription.default": hint,
    "node.a11yDescription.keyboardDisabled": hint,
    "node.a11yDescription.ariaLiveMessage": ({ x, y }) => `Figura movida para x ${x}, y ${y}`,
    "edge.a11yDescription.default": "Pressione Enter ou Espaço para selecionar a conexão. Escape solta a seleção.",
  };
}
