import type { PublicationBlockReason, PublicationReference } from "./publicationContract";
import { reviewReasonOf } from "./reviewFailure";

export const PUBLICATION_STAGE_LABEL = "Publicação";
export const PUBLICATION_LOADING = "Carregando a publicação…";
export const PUBLICATION_LOAD_FAILED = "Não foi possível carregar a publicação agora. Tentaremos de novo.";
export const PUBLICATION_START_FAILED = "Não foi possível publicar agora. Tente de novo.";
export const WORKTREE_REMOVE_FAILED = "Não foi possível remover o worktree agora. Tente de novo.";
export const NOT_PUBLISHED_YET = "Ainda não publicado";
export const PUBLISHING_HEADLINE = "Publicando…";
export const PUBLISHED_HEADLINE = "Publicado";
export const BLOCKED_HEADLINE = "Não publicado";
export const REMOVED_HEADLINE = "Worktree removido";
export const PUBLISH_LABEL = "Publicar";
export const RETRY_LABEL = "Tentar de novo";
export const REPUBLISH_LABEL = "Publicar de novo";
export const START_ACTION_LABEL = { publish: PUBLISH_LABEL, retry: RETRY_LABEL, republish: REPUBLISH_LABEL } as const;
export const REMOVE_WORKTREE_LABEL = "Remover worktree";
export const REMOVE_CONFIRM_LABEL = "Remover";
export const CANCEL_LABEL = "Cancelar";
export const REMOVE_CANCEL_LABEL = CANCEL_LABEL;
export const REMOVE_CONFIRM_TEXT = "Remover worktree apaga a pasta do worktree e a branch local. Depois disso, o trabalho local fica encerrado: não dá para abrir sessões, revisões nem publicações. Remover?";
export const OPEN_CONVERSATION_LABEL = "Abrir conversa";
export const BRANCH_LABEL = "Branch";
export const BASE_FIELD_LABEL = "Base do PR";
export const AGENT_LEGEND = "Agente da publicação";
export const COMMITS_HEADING = "Commits";
export const LEFT_OUT_HEADING = "Deixados de fora";
export const LAST_OPENED_LABEL = "Último PR aberto";
export const RERUN_REGRESSION_LABEL = "Rodar a Regressão de novo";
export const BASE_REFUSED_NOTE = "Nada foi publicado.";
export const BASE_UNAVAILABLE_MESSAGE = "Não foi possível conferir a base. Tente de novo.";
export const baseConflictHeading = (base: string) => `A base ${base} conflita com o trabalho`;
export const openedInConflictHeading = (base: string) => `O PR abriu em conflito com a base ${base}`;
export const BASE_WARNING_NOTE = "É só um aviso: a publicação segue.";
export const BASE_UNCHECKED_WARNING = "A base não foi conferida.";

const BLOCK_REASON_TEXT: Record<PublicationBlockReason, string> = {
  work_closed: "O trabalho local foi encerrado",
  publishing: "Há uma publicação em andamento",
  session_busy: "Há uma sessão trabalhando agora",
  review_not_approved: "Publique depois de uma revisão aprovada",
  execution_review_pending: "Publique depois da revisão da execução aprovada ou das pendências aceitas.",
  regression_pending: "Publique depois da Regressão aprovada ou aceita",
  regression_stale: "O código mudou depois da Regressão. Rode de novo ou aceite as mudanças.",
  regression_unknown: "Não foi possível conferir se o código mudou",
  map_preparing: "A atualização do mapa está sendo preparada",
  map_pending: "Falta reconciliar o mapa",
  map_failed: "A proposta de atualização do mapa falhou",
  no_issue: "A publicação exige uma Issue associada ao trabalho",
};

export const blockReasonText = (reason: PublicationBlockReason) => BLOCK_REASON_TEXT[reason];

export function mapPendingText(targets: number) {
  if (targets === 0) return `${BLOCK_REASON_TEXT.map_pending}: conclua a atualização`;
  return `${BLOCK_REASON_TEXT.map_pending}: ${targets} ${targets === 1 ? "alvo" : "alvos"} sem decisão`;
}

export function referenceText(reference: PublicationReference, issueNumber: number) {
  return reference === "closes" ? `Fecha a Issue #${issueNumber}` : `Mantém a Issue #${issueNumber} aberta`;
}

export const createsBranchText = (branch: string, from: string) => `Será criada a branch ${branch} a partir de ${from}`;
export const pullRequestLabel = (number: string) => `PR #${number}`;

export function removedByText(name: string | null, removedAt: string) {
  const when = new Date(removedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  return name ? `Removido por ${name} em ${when}` : `Removido em ${when}`;
}

export function publicationFailureMessage(error: unknown, fallback: string) {
  return reviewReasonOf(error) && error instanceof Error ? error.message : fallback;
}
