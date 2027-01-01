import { CONNECTION_TYPE_LABELS, ENTITY_TYPE_LABELS } from "@/features/application-map/flowLabels";
import type { MapOperation, TargetKind } from "./targetModel";

export const OPERATION_LABELS: Record<MapOperation, string> = { create: "Criar", change: "Alterar", remove: "Remover", investigate: "Investigar" };
export const TARGETS_LABEL = "Alvos no mapa";
export const NO_TARGETS = "Nenhum alvo.";
export const PROPOSAL_LABEL = "Nova parte:";
export const REMOVED_FROM_MAP = "Removido do mapa. Tire ou troque este alvo.";
export const TARGET_LIMIT_REACHED = "Limite de 20 alvos atingido.";
export const OPERATION_GROUP = "Operação";
export const INTENT_LABEL = "Intenção";
export const SEARCH_LABEL = "Buscar no mapa";
export const RESULTS_LABEL = "Resultados da busca";
export const NOTHING_FOUND = "Nenhum item encontrado. Descreva a parte nova na conversa.";
export const ALREADY_CHOSEN = "já é alvo";
export const ADD_TARGET = "Adicionar alvo";
export const CANCEL = "Cancelar";
export const REMOVE_TARGET = "Tirar";
export const MAP_LOAD_FAILED = "Não foi possível carregar o mapa.";
export const MAP_LOADING = "Carregando o mapa…";
export const RETRY = "Tentar de novo";

export function resultsCount(total: number, visible: number) {
  const found = total === 1 ? "1 resultado" : `${total} resultados`;
  return total > visible ? `${found}; mostrando os ${visible} primeiros. Refine a busca.` : found;
}

const UNKNOWN_TYPE = "Item do mapa";
const LABELS_BY_KIND: Record<TargetKind, Record<string, string>> = { entity: ENTITY_TYPE_LABELS, connection: CONNECTION_TYPE_LABELS };

export function targetTypeLabel(kind: TargetKind, type: string | null) {
  const label = LABELS_BY_KIND[kind][type ?? ""] ?? UNKNOWN_TYPE;
  return kind === "connection" ? `Conexão · ${label}` : label;
}
