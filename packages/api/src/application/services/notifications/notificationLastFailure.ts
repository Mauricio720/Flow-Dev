import type { NotificationChannelsDao } from "../../database/dao/notificationChannelsDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";

type FailureRecords = { settings: NotificationSettingsDao; channels?: NotificationChannelsDao };
type FailureMark = { userId: string; channel: "email" | "telegram"; at: Date | null };

export async function recordLastFailure(records: FailureRecords, { userId, channel, at }: FailureMark) {
  if (records.channels) return records.channels.setLastFailure(userId, channel, at);
  if (channel !== "email") return;
  return at ? records.settings.setLastFailure(userId, at) : records.settings.clearLastFailure(userId);
}
