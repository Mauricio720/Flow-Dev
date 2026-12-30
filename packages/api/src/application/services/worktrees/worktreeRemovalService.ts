import type { PublicationDao } from "../../database/dao/publicationDao";
import type { ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import type { TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { isActiveSession } from "../../terminal/terminalSessionStatus";
import type { WorktreeManager } from "../../worktrees/worktreeManager";
import { TaskError } from "../tasks/taskErrors";
import { branchWarningOf, cleanupWarningOf, folderRefusedMessage, gitRemovalBlock, removalStateBlock } from "./worktreeRemovalRules";
import { effectiveChoice, worktreeTargetOf } from "./worktreeRules";
import type { BaseBackupCleanup } from "./baseBackupCleanup";

export type WorktreeRemovalDeps = { choices: Pick<WorktreeChoiceDao, "state" | "markRemoved">; publications: Pick<PublicationDao, "latestForTask">; reviews: Pick<ReviewCycleDao, "findOpen">; sessions: Pick<TerminalExecutionDao, "sessionsOf">; worktrees: Pick<WorktreeManager, "removal" | "remove">; backups: Pick<BaseBackupCleanup, "forFolder"> };
const OPENED_STATE = "opened";

export type WorktreeRemovalTarget = { taskId: string; issueNumber: number; checkoutRoot: string };
export type WorktreeRemovalRequest = WorktreeRemovalTarget & { actorId: string; at: Date };
export type WorktreeRemovalOutcome = { branchDeleted: boolean; branchWarning: string | null };

export class WorktreeRemovalService {
  constructor(private readonly deps: WorktreeRemovalDeps) {}

  async blockReason(input: WorktreeRemovalTarget): Promise<string | null> {
    const stateBlock = removalStateBlock(await this.stateOf(input.taskId));
    if (stateBlock) return stateBlock;
    return gitRemovalBlock(await this.deps.worktrees.removal(worktreeTargetOf(input.checkoutRoot, input.issueNumber)));
  }

  async remove(input: WorktreeRemovalRequest): Promise<WorktreeRemovalOutcome> {
    const reason = await this.blockReason(input);
    if (reason) throw blocked(reason);
    const target = worktreeTargetOf(input.checkoutRoot, input.issueNumber);
    const result = await this.deps.worktrees.remove(target);
    if (result.kind === "refused") throw blocked(folderRefusedMessage(result.gitReason));
    await this.deps.choices.markRemoved({ taskId: input.taskId, actorId: input.actorId, at: input.at });
    await this.deps.backups.forFolder({ taskId: input.taskId, checkoutRoot: input.checkoutRoot });
    const warnings = [result.branchDeleted ? null : branchWarningOf(target.branch, result.gitReason), result.cleanupFailure ? cleanupWarningOf(result.cleanupFailure) : null].filter((warning) => warning !== null);
    return { branchDeleted: result.branchDeleted, branchWarning: warnings.length > 0 ? warnings.join(" ") : null };
  }

  private async stateOf(taskId: string) {
    const [choice, latest, cycle, sessions] = await Promise.all([this.deps.choices.state(taskId), this.deps.publications.latestForTask(taskId), this.deps.reviews.findOpen(taskId), this.deps.sessions.sessionsOf(taskId)]);
    const closingSessionId = latest?.state === OPENED_STATE ? latest.sessionId : null;
    const sessionOpen = sessions.some((session) => session.id !== closingSessionId && isActiveSession(session.status));
    return { mode: effectiveChoice(choice).mode, removed: choice.removedAt !== null, latestPublication: latest?.state ?? null, cycleActive: cycle !== null, sessionOpen };
  }
}

function blocked(message: string) {
  return new TaskError("worktree_remove_blocked", { message });
}
