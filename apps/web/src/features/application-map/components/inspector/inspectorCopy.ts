import type { MapRevision } from "../../mapContract";

export const INSPECTOR_LABEL = "Inspetor";
export const NOTHING_SELECTED = "Selecione uma figura ou uma conexão para ver os dados e o histórico.";
export const ITEM_GONE = "Este item não está mais no mapa.";
export const NOT_INFORMED = "Não informado";
export const CONNECTIONS_TITLE = "Conexões";
export const NO_CONNECTIONS = "Nenhuma conexão.";
export const HISTORY_TITLE = "Histórico";
export const HISTORY_LOADING = "Carregando o histórico";
export const HISTORY_FAILED = "Não foi possível carregar o histórico.";
export const HISTORY_EMPTY = "Sem revisões.";
export const SEE_MORE = "Ver mais";
export const UNKNOWN_AUTHOR = "Pessoa removida";
export const DIRECTION_LABELS: Record<string, string> = { forward: "Da origem para o destino", both: "Nos dois sentidos" };
export const ACTION_LABELS: Record<MapRevision["action"], string> = { created: "Criado", updated: "Alterado", removed: "Removido", restored: "Trazido de volta" };
export const FIELD_LABELS = { name: "Nome", type: "Tipo", state: "Estado", technology: "Tecnologia", responsibility: "Responsabilidade", codeRefs: "Referências a código", parentId: "Dentro de", sourceId: "Origem", targetId: "Destino", direction: "Direção", protocol: "Protocolo", evidence: "Evidência" } as const;
