export const MAP_LINKS_TITLE = "Itens do mapa";
export const MAP_LINKS_LOADING = "Carregando os itens do mapa…";
export const MAP_LINKS_FAILED = "Não foi possível carregar os itens do mapa.";
export const MAP_LINKS_EMPTY = "Nenhum item do mapa vinculado.";
export const MAP_WITHOUT_ITEMS = "O mapa do projeto ainda não tem itens.";
export const LINK_ACTION = "Vincular ao mapa";
export const CHANGE_LINK = "Alterar";
export const SAVE_LINK = "Salvar";
export const REMOVED_STATE = "Removido";
export const UNKNOWN_ITEM = "Item do mapa";
export const UNKNOWN_PERSON = "Pessoa removida";
export const UNLINKED_NOTE = "Esta issue veio do GitHub e ainda não está ligada a nenhum item do mapa. Vincular é opcional e não bloqueia nenhuma etapa.";

const FAILURE_FALLBACK = "Não foi possível salvar o vínculo. Tente de novo.";
const FAILURE_COPY: Record<string, string> = {
  map_link_conflict: "Este vínculo mudou. Confira o valor atual e tente novamente.",
  map_link_last: "Adicione outro alvo antes de remover o último vínculo.",
  map_target_invalid: "Este item não está mais no mapa.",
  repository_archived: "O repositório está arquivado, e os vínculos ficam só para leitura.",
  deletion_fenced: "Esta issue está sendo excluída.",
};

export function linkFailureMessage(reason: string | null) {
  return (reason && FAILURE_COPY[reason]) || FAILURE_FALLBACK;
}
