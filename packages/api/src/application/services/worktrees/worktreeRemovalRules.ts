import type { PublicationState } from "../../database/dao/publicationDao";
import { WORKTREE_MODE, type WorktreeMode } from "../../worktrees/worktreeChoice";
import type { WorktreeRemoval } from "../../worktrees/worktreeManager";
import { WORK_CLOSED_MESSAGE } from "./worktreeErrorCatalog";

export type RemovalStateInput = { mode: WorktreeMode | null; removed: boolean; latestPublication: PublicationState | null; cycleActive: boolean; sessionOpen: boolean };

export const REMOVAL_MESSAGES = {
  noWorktree: "Este trabalho não usa worktree",
  publishing: "Há uma publicação em andamento",
  notPublished: "Remova o worktree depois de uma publicação aberta",
  cycleActive: "Há uma revisão em andamento neste trabalho",
  sessionOpen: "Há uma sessão aberta neste trabalho; encerre-a antes de remover o worktree",
  dirty: "Há mudanças não commitadas no worktree",
  unpushed: "Há commits que não estão no origin",
  no_upstream: "A branch não está no origin",
  origin_unavailable: "Não foi possível consultar o origin agora; tente de novo",
  missing: "A pasta do worktree não existe mais",
} as const;

const OPENED_STATE: PublicationState = "opened";
const PUBLISHING_STATE: PublicationState = "publishing";

export function removalStateBlock(input: RemovalStateInput): string | null {
  if (input.removed) return WORK_CLOSED_MESSAGE;
  if (input.mode !== WORKTREE_MODE) return REMOVAL_MESSAGES.noWorktree;
  if (input.latestPublication === PUBLISHING_STATE) return REMOVAL_MESSAGES.publishing;
  if (input.latestPublication !== OPENED_STATE) return REMOVAL_MESSAGES.notPublished;
  if (input.cycleActive) return REMOVAL_MESSAGES.cycleActive;
  if (input.sessionOpen) return REMOVAL_MESSAGES.sessionOpen;
  return null;
}

export function gitRemovalBlock(removal: WorktreeRemoval): string | null {
  return removal.kind === "blocked" ? REMOVAL_MESSAGES[removal.reason] : null;
}

export function folderRefusedMessage(gitReason: string) {
  return `O git não removeu o worktree: ${gitReason}`;
}

export function branchWarningOf(branch: string, gitReason: string) {
  return `Worktree removido; a branch ${branch} não pôde ser apagada: ${gitReason}`;
}

export function cleanupWarningOf(reason: string) {
  return `Worktree removido, mas a limpeza do projeto (worktree:cleanup) falhou: ${reason}`;
}
