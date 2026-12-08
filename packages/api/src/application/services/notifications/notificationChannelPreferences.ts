import type { NotificationChannelsDao } from "../../database/dao/notificationChannelsDao";
import type { NotificationChannel } from "../../notifications/channelSender";
import { NOTIFICATION_GROUPS, type NotificationGroup } from "./notificationCatalog";

export type ChannelPreferences = { enabled: boolean; groups: Record<NotificationGroup, boolean>; lastFailureAt: Date | null };
export type NotificationChannelPreferences = ReturnType<typeof createNotificationChannelPreferences>;
type UpdateChannelInput = { channel: NotificationChannel; enabled?: boolean; groups?: Partial<Record<NotificationGroup, boolean>> };

const DEFAULT_GROUPS = { waiting: true, completed: true, failures: true };

export function createNotificationChannelPreferences(input: { channels: NotificationChannelsDao; clock?: () => Date }) {
  const clock = input.clock ?? (() => new Date());
  return {
    readChannels: async (userId: string): Promise<Record<NotificationChannel, ChannelPreferences>> => {
      const rows = await input.channels.readForUser(userId);
      return { email: findChannel(rows, "email", true), app: findChannel(rows, "app", true), telegram: findChannel(rows, "telegram", false) };
    },
    updateChannel: async (userId: string, update: UpdateChannelInput) => {
      const current = await input.channels.readForUser(userId);
      const previous = findChannel(current, update.channel, update.channel !== "telegram");
      await input.channels.upsert({ userId, channel: update.channel, enabled: update.enabled ?? previous.enabled, groups: mergeGroups(previous.groups, update.groups), lastFailureAt: previous.lastFailureAt, updatedAt: clock() });
      return findChannel(await input.channels.readForUser(userId), update.channel, update.channel !== "telegram");
    },
  };
}

function findChannel(rows: Awaited<ReturnType<NotificationChannelsDao["readForUser"]>>, channel: NotificationChannel, defaultEnabled: boolean): ChannelPreferences {
  const row = rows.find((item) => item.channel === channel);
  return { enabled: row?.enabled ?? defaultEnabled, groups: row?.groups ?? { ...DEFAULT_GROUPS }, lastFailureAt: row?.lastFailureAt ?? null };
}

function mergeGroups(current: Record<NotificationGroup, boolean>, update?: Partial<Record<NotificationGroup, boolean>>) {
  return Object.fromEntries(NOTIFICATION_GROUPS.map((group) => [group, update?.[group] ?? current[group]])) as Record<NotificationGroup, boolean>;
}
