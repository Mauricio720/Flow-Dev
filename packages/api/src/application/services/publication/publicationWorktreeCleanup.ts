import type { PublicationRecord } from "../../database/dao/publicationDao";
import { WORKTREE_MODE } from "../../worktrees/worktreeChoice";
import type { WorktreeChoiceService } from "../worktrees/worktreeChoiceService";
import type { WorktreeLog } from "../worktrees/worktreeLog";
import { TaskError } from "../tasks/taskErrors";
import type { PublicationStageLoader } from "./publicationStageLoader";

export type PublicationWorktreeCleanupDeps = { stages: Pick<PublicationStageLoader, "taskContext">; worktrees: Pick<WorktreeChoiceService, "remove">; log: Pick<WorktreeLog, "autoRemovalSkipped"> };

export class PublicationWorktreeCleanup {
  constructor(private readonly deps: PublicationWorktreeCleanupDeps) {}

  async afterOpened(record: PublicationRecord) {
    const task = await this.deps.stages.taskContext({ taskId: record.taskId, projectId: record.projectId });
    if (task?.mode !== WORKTREE_MODE || !task.issueNumber || !task.checkoutRoot) return;
    try {
      await this.deps.worktrees.remove({ taskId: record.taskId, actorId: record.startedBy, issueNumber: task.issueNumber, checkoutRoot: task.checkoutRoot });
    } catch (error) {
      this.deps.log.autoRemovalSkipped({ taskId: record.taskId, reason: skipReasonOf(error) });
    }
  }
}

function skipReasonOf(error: unknown) {
  if (error instanceof TaskError) return error.fieldErrors?.message ?? error.reason;
  return error instanceof Error ? error.message : String(error);
}
