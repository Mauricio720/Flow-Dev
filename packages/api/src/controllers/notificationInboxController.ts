import { TRPCError } from "@trpc/server";
import { NotificationInboxError, type NotificationInboxService } from "../application/services/notifications/inboxService";
import type { SessionPrincipal } from "../context";

export class NotificationInboxController {
  constructor(private readonly service: NotificationInboxService) {}
  unreadCount(actor: SessionPrincipal) { return this.handle(() => this.service.unreadCount(actor.userId)); }
  list(actor: SessionPrincipal, input: { cursor?: string }) { return this.handle(() => this.service.list(actor.userId, input.cursor)); }
  markRead(actor: SessionPrincipal, input: { id: string }) { return this.handle(() => this.service.markRead(actor.userId, input.id)); }
  markAllRead(actor: SessionPrincipal) { return this.handle(() => this.service.markAllRead(actor.userId)); }
  private async handle<T>(operation: () => Promise<T>) {
    try { return await operation(); } catch (error) { throw toInboxTrpcError(error); }
  }
}

function toInboxTrpcError(error: unknown) {
  if (!(error instanceof NotificationInboxError)) return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível carregar as notificações", cause: error });
  return new TRPCError({ code: error.reason === "not_found" ? "NOT_FOUND" : "BAD_REQUEST", message: error.reason, cause: error });
}
