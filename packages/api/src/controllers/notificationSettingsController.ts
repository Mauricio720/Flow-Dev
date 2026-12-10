import { TRPCError } from "@trpc/server";
import type { SessionPrincipal } from "../context";
import type { createNotificationSettingsService } from "../application/services/notifications/notificationSettingsService";
import { NotificationSettingsError } from "../application/services/notifications/notificationSettingsError";
import type { NotificationChannel } from "../application/notifications/channelSender";

type Service = ReturnType<typeof createNotificationSettingsService>;
const PRECONDITION_REASONS: NotificationSettingsError["reason"][] = ["no_pending", "not_configured", "telegram_not_configured"];

export class NotificationSettingsController {
  constructor(private readonly service: Service) {}
  get(actor: SessionPrincipal) { return this.service.get(actor.userId); }
  saveEmail(actor: SessionPrincipal, input: { email: string }) { return this.handle(() => this.service.saveEmail(actor.userId, input.email)); }
  resendConfirmation(actor: SessionPrincipal) { return this.handle(() => this.service.resendConfirmation(actor.userId)); }
  confirm(actor: SessionPrincipal, input: { token: string }) { return this.handle(() => this.service.confirm(actor.userId, input.token)); }
  updateChannel(actor: SessionPrincipal, input: { channel: NotificationChannel; enabled?: boolean; groups?: { waiting?: boolean; completed?: boolean; failures?: boolean } }) { return this.service.updateChannel(actor.userId, input); }
  updateAlerts(actor: SessionPrincipal, input: { sound?: boolean; highlight?: boolean }) { return this.handle(() => this.service.updateAlerts(actor.userId, input)); }
  unsubscribe(input: { token: string }) { return this.handle(() => this.service.unsubscribe(input.token)); }
  private async handle<T>(operation: () => Promise<T>) { try { return await operation(); } catch (error) { throw mapNotificationSettingsError(error); } }
}

export function mapNotificationSettingsError(error: unknown): never {
  if (error instanceof TRPCError) throw error;
  if (!(error instanceof NotificationSettingsError)) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível atualizar as notificações", cause: error });
  const code = error.reason === "too_many_requests" ? "TOO_MANY_REQUESTS" : PRECONDITION_REASONS.includes(error.reason) ? "PRECONDITION_FAILED" : "BAD_REQUEST";
  throw new TRPCError({ code, message: error.reason, cause: error });
}
