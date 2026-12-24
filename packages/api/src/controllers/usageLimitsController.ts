import type { SessionPrincipal } from "../context";
import type { UsageLimitsService } from "../application/services/usage-limits/usageLimitsService";

export class UsageLimitsController {
  constructor(private readonly service: UsageLimitsService) {}
  forOwner(actor: SessionPrincipal) { return this.service.forOwner(actor.userId); }
  forWork(actor: SessionPrincipal, input: { taskId: string }) { return this.service.forWork(actor.userId, input.taskId); }
  forSession(actor: SessionPrincipal, input: { taskId: string; sessionId: string }) { return this.service.forSession(actor.userId, input); }
}
