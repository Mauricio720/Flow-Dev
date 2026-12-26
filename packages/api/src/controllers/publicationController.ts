import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import type { PublicationService } from "../application/services/publication/publicationService";
import type { SessionPrincipal } from "../context";
import type { ManualStartGuard } from "../application/services/automation/manualStartGuard";

export type PublicationScope = { projectId: string; taskId: string };
export type PublicationStartRequest = PublicationScope & { requestKey: string; baseBranch: string; choice: import("../application/terminal/sessionAgentCatalog").AgentChoice };

export class PublicationController {
  constructor(private readonly deps: { service: Pick<PublicationService, "stage" | "start">; authorization: Pick<WorkAuthorization, "requireRead" | "requireOperate">; manualStart?: Pick<ManualStartGuard, "requireManual"> }) {}

  async get(actor: SessionPrincipal, input: PublicationScope) {
    await this.deps.authorization.requireRead({ ...input, actorId: actor.userId });
    return this.deps.service.stage(input);
  }

  async start(actor: SessionPrincipal, input: PublicationStartRequest) {
    await this.deps.authorization.requireOperate({ projectId: input.projectId, taskId: input.taskId, actorId: actor.userId }, { action: "publication.start" });
    await this.deps.manualStart?.requireManual(input.taskId);
    return this.deps.service.start({ ...input, actorId: actor.userId });
  }
}
