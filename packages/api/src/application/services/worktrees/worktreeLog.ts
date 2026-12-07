export type WorktreeRemovedEvent = { taskId: string; branchDeleted: boolean };
export type WorktreeAutoRemovalSkippedEvent = { taskId: string; reason: string };

export interface WorktreeLog {
  removed(event: WorktreeRemovedEvent): void;
  autoRemovalSkipped(event: WorktreeAutoRemovalSkippedEvent): void;
}

export class ConsoleWorktreeLog implements WorktreeLog {
  removed(event: WorktreeRemovedEvent) {
    console.info("[worktree_removed]", JSON.stringify(event));
  }

  autoRemovalSkipped(event: WorktreeAutoRemovalSkippedEvent) {
    console.warn("[worktree_auto_removal_skipped]", JSON.stringify(event));
  }
}
