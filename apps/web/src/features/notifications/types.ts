import type { RouterOutputs } from "@flow-dev/api";

type TransportSettings = RouterOutputs["notifications"]["settings"]["get"];
export type RawNotificationSettings = Omit<TransportSettings, "lastFailureAt"> & { lastFailureAt: Date | string | null };
export type NotificationSettings = Omit<TransportSettings, "lastFailureAt"> & { lastFailureAt: string | null };
export type NotificationGroup = keyof NotificationSettings["groups"];

export function toNotificationSettings(settings: RawNotificationSettings): NotificationSettings {
  const failure = settings.lastFailureAt;
  return { ...settings, lastFailureAt: failure ? new Date(failure).toISOString() : null };
}
