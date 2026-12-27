export const SESSION_VIEWS_LABEL = "Partes da sessão";
export const SESSION_VIEW_LABEL = { conversation: "Conversa", document: "Documento" } as const;
export type SessionView = keyof typeof SESSION_VIEW_LABEL;
export const SESSION_VIEWS: SessionView[] = ["conversation", "document"];
export const QUESTION_WAITING_LABEL = "aguardando você";
export const SESSION_DOCUMENTS_LABEL = "Documentos do trabalho";
export const NEW_DOCUMENT_LABEL = "Novo";
export const PENDING_REQUEST_LABEL = "Pedido aguardando você";
export const COLLAPSE_COMPOSER_LABEL = "Recolher";

export function moreRequestsNote(count: number) {
  return count === 1 ? "Mais 1 pedido aguarda você depois deste." : `Mais ${count} pedidos aguardam você depois deste.`;
}
