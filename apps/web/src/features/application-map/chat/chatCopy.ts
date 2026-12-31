export const CHAT_LABEL = "Chat do mapa";
export const COMPOSER_LABEL = "Pedido para o mapa";
export const COMPOSER_PLACEHOLDER = "Peça uma mudança no mapa";
export const COMPOSER_HINT = "Enter envia. Shift+Enter quebra a linha.";
export const SEND = "Enviar";
export const SENDING = "Enviando";
export const CHAT_LOADING = "Carregando a conversa";
export const CHAT_FAILED = "Não foi possível carregar a conversa.";
export const ACTION_FAILED = "Não foi possível confirmar com o servidor. Tente de novo.";
export const RETRY = "Tentar de novo";
export const CANCEL = "Cancelar";
export const YOU = "Você";
export const ASSISTANT = "System Design";
export const EMPTY_TITLE = "Comece por um exemplo";
export const EMPTY_HINT = "Descreva as partes do sistema e como elas se ligam. O exemplo preenche o campo e não envia.";
export const EXAMPLES = [
  "Um frontend Next.js que chama um backend em Node, que lê e grava em um banco PostgreSQL",
  "Dois frontends, um gateway, um serviço, um worker, uma fila e um banco, com as ligações entre eles",
];
export const APPLIED_TITLE = "Gravado";
export const REFUSED_TITLE = "Não gravado";
export const ACTION_LABELS = { created: "Criado", updated: "Alterado", removed: "Removido", restored: "Trazido de volta" } as const;
export const CANCELLED = "Pedido cancelado. Nada mudou no mapa.";
export const QUEUED = "Na fila";
export const RUNNING = "Em execução";

export function runningOn(machine: string) {
  return `O pedido roda na máquina ${machine}.`;
}

export function stalledOn(machine: string) {
  return `A máquina ${machine} não está respondendo. Abra o Flow Dev nela para o pedido andar.`;
}
export const REMOVAL_TITLE = "Confirmar remoção";
export const REMOVAL_KINDS = { entity: "Entidade", connection: "Conexão" } as const;
export const REMOVAL_HINT = "Nada sai do mapa antes da sua confirmação.";
export const REMOVAL_CHANGED = "A lista mudou desde que foi mostrada. Nada foi removido; confira de novo.";
export const OPEN_SETTINGS = "Abrir Configurações";

export function removeLabel(count: number) {
  return count === 1 ? "Remover 1 item" : `Remover ${count} itens`;
}

export function contextText(level: string, selected: string | null) {
  return selected ? `Nível: ${level} · Selecionado: ${selected}` : `Nível: ${level}`;
}
