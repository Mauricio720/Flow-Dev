import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import type { WorkTimeService } from "../application/services/work-time/workTimeService";
import type { SessionPrincipal } from "../context";

export class WorkTimeController {
  constructor(private readonly deps: { service: Pick<WorkTimeService, "read">; authorization: Pick<WorkAuthorization, "requireRead"> }) {}

  async get(actor: SessionPrincipal, input: { projectId: string; taskId: string }) {
    await this.deps.authorization.requireRead({ ...input, actorId: actor.userId });
    return this.deps.service.read(input.taskId);
  }
}
