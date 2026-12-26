import type { TaskSetReadDao } from "../application/database/dao/taskSetReadDao";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { ProjectUnavailableError } from "../application/services/access/projectAccessService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { ReadAccessGate } from "../application/services/projects/readAccessGate";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { QaCycleService, QaStartInput } from "../application/services/review/qaCycleService";
import type { QaContentService } from "../application/services/review/qaContentService";
import type { QaContentInput, QaPlanInput } from "../application/database/dao/qaContentDao";
import type { SessionPrincipal } from "../context";
import type { AgentChoice } from "../application/terminal/sessionAgentCatalog";
import type { ManualStartGuard } from "../application/services/automation/manualStartGuard";

export type QaScope = { projectId: string; taskId: string };
export type QaStartRequest = Omit<QaStartInput, "actorId">;
export type QaRequest = { projectId: string; taskId: string; cycleId: string; revision: number; action: "stop" | "retry" | "accept" | "fix"; qa?: AgentChoice; executor?: AgentChoice };
type Deps = { service: Pick<QaCycleService, "get" | "start" | "request">; content: Pick<QaContentService, "content" | "plan" | "bugs">; repositories: Pick<RepositoryAccessService, "requireRead">; tasks: Pick<TaskSetReadDao, "taskInProject">; authorization: Pick<WorkAuthorization, "requireOperate">; manualStart?: Pick<ManualStartGuard, "requireManual">; now?: () => Date };

export class QaCycleController {
  private readonly gate: ReadAccessGate;

  constructor(private readonly deps: Deps) {
    this.gate = new ReadAccessGate(deps.repositories);
  }

  async get(actor: SessionPrincipal, input: QaScope) {
    await this.requireReadTask(actor, input);
    return this.deps.service.get(input.taskId);
  }

  async start(actor: SessionPrincipal, input: QaStartRequest) {
    await this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action: "qa.start" });
    await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.start({ ...input, actorId: actor.userId });
  }

  async request(actor: SessionPrincipal, input: QaRequest) {
    await this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action: `qa.${input.action}` });
    if (input.action !== "stop") await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.request({ ...input, by: actor.userId, at: (this.deps.now ?? (() => new Date()))() });
  }

  async content(actor: SessionPrincipal, input: QaContentInput) {
    await this.requireReadTask(actor, input);
    return this.deps.content.content(input);
  }

  async plan(actor: SessionPrincipal, input: QaPlanInput) {
    await this.requireReadTask(actor, input);
    return this.deps.content.plan(input);
  }

  async bugs(actor: SessionPrincipal, input: QaPlanInput) {
    await this.requireReadTask(actor, input);
    return this.deps.content.bugs(input);
  }

  private async requireReadTask(actor: SessionPrincipal, input: QaScope) {
    try { await this.gate.require(actor, input.projectId); } catch (error) { if (error instanceof ProjectUnavailableError) throw new TaskError("access_revoked", undefined, error); throw error; }
    if (!(await this.deps.tasks.taskInProject(input.projectId, input.taskId))) throw new TaskError("task_unavailable");
  }
}
