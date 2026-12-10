import type { RouterOutputs } from "@flow-dev/api";

type TransportSettings = RouterOutputs["notifications"]["settings"]["get"];
type TransportChannel = TransportSettings["channels"]["email"];
type Moment = Date | string | null;

export type NotificationChannel = keyof TransportSettings["channels"];
export type NotificationGroup = keyof TransportSettings["groups"];
export type ChannelSettings = Omit<TransportChannel, "lastFailureAt"> & { lastFailureAt: string | null };
export type RawNotificationSettings = Omit<TransportSettings, "lastFailureAt" | "channels"> & { lastFailureAt: Moment; channels: Record<NotificationChannel, Omit<TransportChannel, "lastFailureAt"> & { lastFailureAt: Moment }> };
export type NotificationSettings = Omit<TransportSettings, "lastFailureAt" | "channels"> & { lastFailureAt: string | null; channels: Record<NotificationChannel, ChannelSettings> };
export type AlertChange = Partial<TransportSettings["alerts"]>;
export type InboxItem = RouterOutputs["notifications"]["inbox"]["list"]["items"][number];
export type UnreadSummary = RouterOutputs["notifications"]["inbox"]["unreadCount"];
export type UnreadLatest = NonNullable<UnreadSummary["latest"]>;
export type UnreadAlerts = UnreadSummary["alerts"];

const toIso = (moment: Moment) => (moment ? new Date(moment).toISOString() : null);

export function toNotificationSettings(settings: RawNotificationSettings): NotificationSettings {
  const channel = (value: RawNotificationSettings["channels"][NotificationChannel]) => ({ ...value, lastFailureAt: toIso(value.lastFailureAt) });
  const { email, app, telegram } = settings.channels;
  return { ...settings, lastFailureAt: toIso(settings.lastFailureAt), channels: { email: channel(email), app: channel(app), telegram: channel(telegram) } };
}
