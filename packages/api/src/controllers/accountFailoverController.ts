import type { SessionPrincipal } from "../context";
import type { AccountFailoverService } from "../application/services/agent-accounts/accountFailoverService";

export class AccountFailoverController {
  constructor(private readonly service: AccountFailoverService) {}
  get(actor: SessionPrincipal, input: { taskId: string }) { return this.service.get({ taskId: input.taskId, userId: actor.userId }); }
  set(actor: SessionPrincipal, input: { taskId: string; enabled: boolean; version: number }) { return this.service.set({ ...input, userId: actor.userId }); }
}
