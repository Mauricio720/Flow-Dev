import type { WorktreeChoiceState } from "../../database/dao/worktreeChoiceDao";
import { WORKTREE_MODE } from "../../worktrees/worktreeChoice";
import type { WorktreeRemovalService } from "../worktrees/worktreeRemovalService";
import { effectiveChoice } from "../worktrees/worktreeRules";
import type { PublicationWorktree } from "./publicationTypes";
import type { StageTask } from "./publicationStageLoader";

export type WorktreeBlockInput = { taskId: string; task: StageTask; state: WorktreeChoiceState; removal: Pick<WorktreeRemovalService, "blockReason"> };

const CHECKOUT_UNAVAILABLE = "Vincule o clone deste projeto para remover o worktree";

export async function publicationWorktreeBlock(input: WorktreeBlockInput): Promise<PublicationWorktree | null> {
  if (effectiveChoice(input.state).mode !== WORKTREE_MODE) return null;
  if (input.state.removedAt) return { removable: false, removeBlockReason: null, removedAt: input.state.removedAt.toISOString(), removedBy: input.state.removedByName };
  if (!input.task.issueNumber || !input.task.checkoutRoot) return { removable: false, removeBlockReason: CHECKOUT_UNAVAILABLE, removedAt: null, removedBy: null };
  const reason = await input.removal.blockReason({ taskId: input.taskId, issueNumber: input.task.issueNumber, checkoutRoot: input.task.checkoutRoot });
  return { removable: reason === null, removeBlockReason: reason, removedAt: null, removedBy: null };
}
