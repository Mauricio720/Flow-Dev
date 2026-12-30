import type { WorktreeMode } from "../../worktrees/worktreeChoice";

export type WorktreeChoiceRecord = { mode: WorktreeMode; chosenByUserId: string; chosenAt: Date; removedAt: Date | null; removedBy: string | null };
export type WorktreeChoiceState = { choice: WorktreeChoiceRecord | null; opened: boolean; removedAt: Date | null; removedBy: string | null; removedByName: string | null; baseStart?: { kind: "diverged" | "unverified"; baseBranch: string } | null };
export type SaveWorktreeChoice = { taskId: string; mode: WorktreeMode; actorId: string; at: Date };

export interface WorktreeChoiceDao {
  state(taskId: string): Promise<WorktreeChoiceState>;
  saveBeforeFirstSession(input: SaveWorktreeChoice): Promise<boolean>;
  markRemoved(input: { taskId: string; actorId: string; at: Date }): Promise<boolean>;
}
