import type { AutomationService } from "../application/services/automation/automationService";
import type { SessionPrincipal } from "../context";
import type { AutomationCriteriaStart } from "../application/services/automation/automationCriteriaStart";

type Scope = { projectId: string; taskId: string };
type Deps = { service: AutomationService; criteriaStart?: Pick<AutomationCriteriaStart, "start">; operatorName?: (userId: string) => Promise<string> };

export class AutomationController {
  constructor(private readonly deps: Deps) {}
  get(actor: SessionPrincipal, input: Scope) { return this.deps.service.get({ ...input, actorId: actor.userId }); }
  start(actor: SessionPrincipal, input: Scope & { requestKey: string; config: Parameters<AutomationService["start"]>[0]["config"]; criteria?: { criteriaId: string; artifactVersion: number } }) {
    if (input.criteria && this.deps.criteriaStart) return this.deps.criteriaStart.start({ ...input, actorId: actor.userId, ...input.criteria });
    return this.deps.service.start({ ...input, actorId: actor.userId });
  }
  async pause(actor: SessionPrincipal, input: Scope & { revision: number }) {
    const actorName = await this.deps.operatorName?.(actor.userId) ?? actor.userId;
    return this.deps.service.pause({ ...input, actorId: actor.userId, actorName });
  }
  resume(actor: SessionPrincipal, input: Scope & { revision: number }) { return this.deps.service.resume({ ...input, actorId: actor.userId, actorName: actor.userId, revision: input.revision }); }
  update(actor: SessionPrincipal, input: Scope & { revision: number; config: Parameters<AutomationService["update"]>[0]["config"] }) { return this.deps.service.update({ ...input, actorId: actor.userId, actorName: actor.userId }); }
  cancel(actor: SessionPrincipal, input: Scope & { revision: number }) { return this.deps.service.cancel({ ...input, actorId: actor.userId, actorName: actor.userId, revision: input.revision }); }
}
