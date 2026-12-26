import type { TaskSetReadDao } from "../application/database/dao/taskSetReadDao";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { ProjectUnavailableError } from "../application/services/access/projectAccessService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { ReadAccessGate } from "../application/services/projects/readAccessGate";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { RegressionCycleService, RegressionRequestInput } from "../application/services/review/regressionCycleService";
import type { RegressionStartInput } from "../application/services/review/regressionStartChecks";
import type { RegressionContentService } from "../application/services/review/regressionContentService";
import type { RegressionContentInput } from "../application/database/dao/regressionContentDao";
import type { SessionPrincipal } from "../context";
import type { ManualStartGuard } from "../application/services/automation/manualStartGuard";

export type RegressionScope = { projectId: string; taskId: string };
export type RegressionStartRequest = Omit<RegressionStartInput, "actorId">;
export type RegressionRequest = Omit<RegressionRequestInput, "by" | "at"> & { projectId: string };
type Deps = { service: Pick<RegressionCycleService, "get" | "start" | "request">; content: Pick<RegressionContentService, "content">; repositories: Pick<RepositoryAccessService, "requireRead">; tasks: Pick<TaskSetReadDao, "taskInProject">; authorization: Pick<WorkAuthorization, "requireOperate">; manualStart?: Pick<ManualStartGuard, "requireManual">; now?: () => Date };

export class RegressionCycleController {
  private readonly gate: ReadAccessGate;

  constructor(private readonly deps: Deps) {
    this.gate = new ReadAccessGate(deps.repositories);
  }

  async get(actor: SessionPrincipal, input: RegressionScope) {
    await this.requireReadTask(actor, input);
    return this.deps.service.get(input);
  }

  async start(actor: SessionPrincipal, input: RegressionStartRequest) {
    await this.requireOperate(actor, input, "regression.start");
    await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.start({ ...input, actorId: actor.userId });
  }

  async request(actor: SessionPrincipal, input: RegressionRequest) {
    await this.requireOperate(actor, input, `regression.${input.action}`);
    if (input.action !== "stop") await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.request({ ...input, by: actor.userId, at: (this.deps.now ?? (() => new Date()))() });
  }

  async content(actor: SessionPrincipal, input: RegressionContentInput) {
    await this.requireReadTask(actor, input);
    return this.deps.content.content(input);
  }

  private requireOperate(actor: SessionPrincipal, input: RegressionScope, action: string) {
    return this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action });
  }

  private async requireReadTask(actor: SessionPrincipal, input: RegressionScope) {
    try { await this.gate.require(actor, input.projectId); } catch (error) { if (error instanceof ProjectUnavailableError) throw new TaskError("access_revoked", undefined, error); throw error; }
    if (!(await this.deps.tasks.taskInProject(input.projectId, input.taskId))) throw new TaskError("task_unavailable");
  }
}
