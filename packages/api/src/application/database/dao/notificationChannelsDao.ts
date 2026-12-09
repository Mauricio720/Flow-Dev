import type { NotificationChannel } from "../../notifications/channelSender";
import type { NotificationGroup } from "../../services/notifications/notificationCatalog";

export type NotificationChannelRow = {
  userId: string;
  channel: NotificationChannel;
  enabled: boolean;
  groups: Record<NotificationGroup, boolean>;
  lastFailureAt: Date | null;
};

export interface NotificationChannelsDao {
  readForUser(userId: string): Promise<NotificationChannelRow[]>;
  upsert(input: NotificationChannelRow & { updatedAt: Date }): Promise<void>;
  setLastFailure(userId: string, channel: "email" | "telegram", at: Date | null): Promise<void>;
}
