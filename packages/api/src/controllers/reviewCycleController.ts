import type { TaskSetReadDao } from "../application/database/dao/taskSetReadDao";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { ProjectUnavailableError } from "../application/services/access/projectAccessService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { ReadAccessGate } from "../application/services/projects/readAccessGate";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { ReviewCycleService } from "../application/services/review/reviewCycleService";
import type { ReviewContentService } from "../application/services/review/reviewContentService";
import type { ReviewContentInput } from "../application/database/dao/reviewContentDao";
import type { ReviewAction } from "../application/services/review/reviewCycleTypes";
import type { SessionPrincipal } from "../context";
import type { AgentChoice } from "../application/terminal/sessionAgentCatalog";
import type { ManualStartGuard } from "../application/services/automation/manualStartGuard";

export type ReviewScope = { projectId: string; taskId: string };
export type ReviewStartRequest = Omit<import("../application/services/review/reviewCycleService").ReviewStartInput, "actorId">;
export type ReviewRequest = ReviewScope & { cycleId: string; revision: number; action: ReviewAction; choice?: AgentChoice };
export type ReviewCycleControllerDeps = { service: Pick<ReviewCycleService, "get" | "start" | "request">; content: Pick<ReviewContentService, "content">; repositories: Pick<RepositoryAccessService, "requireRead">; tasks: Pick<TaskSetReadDao, "taskInProject">; authorization: Pick<WorkAuthorization, "requireOperate">; manualStart?: Pick<ManualStartGuard, "requireManual">; now?: () => Date };

export class ReviewCycleController {
  private readonly gate: ReadAccessGate;
  private readonly now: () => Date;
  constructor(private readonly deps: ReviewCycleControllerDeps) {
    this.gate = new ReadAccessGate(deps.repositories);
    this.now = deps.now ?? (() => new Date());
  }

  async get(actor: SessionPrincipal, input: ReviewScope) {
    await this.requireReadTask(actor, input);
    return this.deps.service.get({ taskId: input.taskId });
  }

  async start(actor: SessionPrincipal, input: ReviewStartRequest) {
    await this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action: "review.start" });
    await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.start({ ...input, actorId: actor.userId });
  }

  async request(actor: SessionPrincipal, input: ReviewRequest) {
    await this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action: `review.${input.action}` });
    if (input.action !== "stop") await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.request({ taskId: input.taskId, cycleId: input.cycleId, revision: input.revision, action: input.action, choice: input.choice, by: actor.userId, at: this.now() });
  }

  async content(actor: SessionPrincipal, input: ReviewContentInput) {
    await this.requireReadTask(actor, input);
    return this.deps.content.content(input);
  }

  private async requireReadTask(actor: SessionPrincipal, input: ReviewScope) {
    try { await this.gate.require(actor, input.projectId); } catch (error) { if (error instanceof ProjectUnavailableError) throw new TaskError("access_revoked", undefined, error); throw error; }
    if (!(await this.deps.tasks.taskInProject(input.projectId, input.taskId))) throw new TaskError("task_unavailable");
  }
}
