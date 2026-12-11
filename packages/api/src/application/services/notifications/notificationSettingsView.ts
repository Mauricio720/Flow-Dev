import type { NotificationSettingsRow } from "../../database/dao/notificationSettingsDao";
import type { TelegramLink } from "../../database/dao/telegramLinksDao";
import type { NotificationChannel } from "../../notifications/channelSender";
import type { ChannelPreferences } from "./notificationChannelPreferences";
import type { NotificationAlerts } from "../../database/dao/notificationAlertsDao";

export type ChannelView = ChannelPreferences & { available: boolean };
type ViewInput = { row: NotificationSettingsRow | null; configured: boolean; channels: Record<NotificationChannel, ChannelPreferences>; telegram: { configured: boolean; link: TelegramLink | null }; alerts: NotificationAlerts };

export function toSettingsView({ row, configured, channels, telegram, alerts }: ViewInput) {
  const linked = Boolean(telegram.link);
  return {
    configured,
    state: emailState(row),
    email: row?.email ?? null,
    pendingEmail: row?.pendingEmail ?? null,
    ...channels.email,
    channels: channelViews(row, channels, telegram.configured && linked),
    telegram: { configured: telegram.configured, linked, displayName: telegram.link?.displayName ?? null },
    alerts,
  };
}

function channelViews(row: NotificationSettingsRow | null, channels: ViewInput["channels"], telegramAvailable: boolean): Record<NotificationChannel, ChannelView> {
  return {
    email: { ...channels.email, available: Boolean(row?.email) },
    app: { ...channels.app, available: true },
    telegram: { ...channels.telegram, available: telegramAvailable },
  };
}

function emailState(row: NotificationSettingsRow | null): "none" | "pending" | "confirmed" {
  if (!row?.email && !row?.pendingEmail) return "none";
  return row.pendingEmail ? "pending" : "confirmed";
}

export type NotificationSettingsView = ReturnType<typeof toSettingsView>;
