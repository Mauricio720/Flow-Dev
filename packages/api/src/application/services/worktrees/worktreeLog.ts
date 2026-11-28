export type WorktreeRemovedEvent = { taskId: string; branchDeleted: boolean };

export interface WorktreeLog {
  removed(event: WorktreeRemovedEvent): void;
}

export class ConsoleWorktreeLog implements WorktreeLog {
  removed(event: WorktreeRemovedEvent) {
    console.info("[worktree_removed]", JSON.stringify(event));
  }
}
