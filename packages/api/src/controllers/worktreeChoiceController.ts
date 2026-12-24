import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import type { PublicationStageLoader } from "../application/services/publication/publicationStageLoader";
import type { PublicationStage } from "../application/services/publication/publicationTypes";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { WorktreeChoiceService } from "../application/services/worktrees/worktreeChoiceService";
import type { WorktreeMode } from "../application/worktrees/worktreeChoice";
import type { SessionPrincipal } from "../context";

export type WorktreeChooseInput = { projectId: string; taskId: string; mode: WorktreeMode };
export type WorktreeRemoveInput = { projectId: string; taskId: string; requestKey: string };
export type WorktreeControllerDeps = { authorization: Pick<WorkAuthorization, "requireOperate">; choices: Pick<WorktreeChoiceService, "choose" | "remove">; stages: Pick<PublicationStageLoader, "taskContext" | "load"> };

export class WorktreeChoiceController {
  constructor(private readonly deps: WorktreeControllerDeps) {}

  async choose(actor: SessionPrincipal, input: WorktreeChooseInput) {
    await this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action: "worktree.choose" });
    return this.deps.choices.choose({ taskId: input.taskId, actorId: actor.userId, mode: input.mode });
  }

  async remove(actor: SessionPrincipal, input: WorktreeRemoveInput): Promise<PublicationStage & { branchWarning: string | null }> {
    const scope = { projectId: input.projectId, taskId: input.taskId };
    await this.deps.authorization.requireOperate({ ...scope, actorId: actor.userId }, { action: "worktree.remove" });
    const task = await this.deps.stages.taskContext(scope);
    if (!task?.issueNumber) throw new TaskError("task_unavailable");
    if (!task.checkoutRoot) throw new TaskError("checkout_missing");
    const { branchWarning } = await this.deps.choices.remove({ taskId: input.taskId, actorId: actor.userId, issueNumber: task.issueNumber, checkoutRoot: task.checkoutRoot });
    return { ...(await this.deps.stages.load(scope)), branchWarning };
  }
}
