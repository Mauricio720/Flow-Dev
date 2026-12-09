import type { createNotificationSettingsService } from "../application/services/notifications/notificationSettingsService";
import type { TelegramAccountService } from "../application/services/notifications/telegramAccountService";
import type { SessionPrincipal } from "../context";

type Settings = Pick<ReturnType<typeof createNotificationSettingsService>, "get">;

export class NotificationTelegramController {
  constructor(private readonly account: TelegramAccountService, private readonly settings: Settings) {}
  createLink(actor: SessionPrincipal) { return this.account.createLink(actor.userId); }
  async unlink(actor: SessionPrincipal) {
    await this.account.unlink(actor.userId);
    return this.settings.get(actor.userId);
  }
}
