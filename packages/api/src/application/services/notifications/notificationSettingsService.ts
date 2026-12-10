import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { NotificationChannel } from "../../notifications/channelSender";
import { NotificationSettingsError } from "./notificationSettingsError";
import { toSettingsView } from "./notificationSettingsView";
import { normalizeNotificationEmail } from "./notificationEmailAddress";
import { queueConfirmation, confirmAddress } from "./notificationConfirmation";
import { generateNotificationNonce, hashNotificationToken } from "./notificationTokens";
import type { NotificationChannelPreferences } from "./notificationChannelPreferences";
import type { NotificationAlertPreferences } from "./notificationAlertPreferences";

export { NotificationSettingsError };
type ServiceInput = { settings: NotificationSettingsDao; deliveries: NotificationDeliveryDao; channels: NotificationChannelPreferences; alerts: NotificationAlertPreferences; telegram: { configured: boolean; links: Pick<TelegramLinksDao, "findByUser"> }; clock?: () => Date; generateNonce?: () => string; tokenSecret: string; configured: boolean };

type ChannelChange = { channel: NotificationChannel; enabled?: boolean; groups?: { waiting?: boolean; completed?: boolean; failures?: boolean } };

export function createNotificationSettingsService(input: ServiceInput) {
  const clock = input.clock ?? (() => new Date());
  const confirmation = { settings: input.settings, deliveries: input.deliveries, clock, generateNonce: input.generateNonce ?? generateNotificationNonce, tokenSecret: input.tokenSecret };
  const getView = async (userId: string) => {
    const [row, channels, link, alerts] = await Promise.all([input.settings.get(userId), input.channels.readChannels(userId), input.telegram.links.findByUser(userId), input.alerts.get(userId)]);
    return toSettingsView({ row, configured: input.configured, channels, telegram: { configured: input.telegram.configured, link }, alerts });
  };
  return {
    get: getView,
    saveEmail: async (userId: string, rawEmail: string) => {
      if (!input.configured) throw new NotificationSettingsError("not_configured");
      const email = normalizeNotificationEmail(rawEmail);
      if (!email) throw new NotificationSettingsError("invalid_email");
      await requestConfirmation(confirmation, userId, email);
      return getView(userId);
    },
    resendConfirmation: async (userId: string) => {
      if (!input.configured) throw new NotificationSettingsError("not_configured");
      const existing = await input.settings.get(userId);
      if (!existing?.pendingEmail) throw new NotificationSettingsError("no_pending");
      await requestConfirmation(confirmation, userId, existing.pendingEmail);
      return getView(userId);
    },
    confirm: async (userId: string, token: string) => {
      if (!await confirmAddress(input.settings, userId, token, clock())) throw new NotificationSettingsError("invalid_link");
      return getView(userId);
    },
    updateChannel: async (userId: string, change: ChannelChange) => {
      await input.channels.updateChannel(userId, change);
      return getView(userId);
    },
    updateAlerts: (userId: string, change: { sound?: boolean; highlight?: boolean }) => input.alerts.update(userId, change),
    unsubscribe: async (token: string) => {
      const row = await input.settings.findByUnsubscribeHash(hashNotificationToken(token));
      if (!row) throw new NotificationSettingsError("invalid_link");
      await input.channels.updateChannel(row.userId, { channel: "email", enabled: false });
      return { done: true as const };
    },
  };
}

async function requestConfirmation(confirmation: Parameters<typeof queueConfirmation>[0], userId: string, email: string) {
  try { await queueConfirmation(confirmation, userId, email); }
  catch (error) { if (error instanceof Error && error.message === "too_many_requests") throw new NotificationSettingsError("too_many_requests"); throw error; }
}
