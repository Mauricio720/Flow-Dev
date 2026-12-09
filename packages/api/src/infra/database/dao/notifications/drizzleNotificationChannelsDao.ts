import { eq } from "drizzle-orm";
import type { NotificationChannelsDao, NotificationChannelRow } from "../../../../application/database/dao/notificationChannelsDao";
import type { Database } from "../../client";
import { userNotificationChannels } from "../../schema";

export class DrizzleNotificationChannelsDao implements NotificationChannelsDao {
  constructor(private readonly database: Database) {}
  async readForUser(userId: string): Promise<NotificationChannelRow[]> {
    const rows = await this.database.select().from(userNotificationChannels).where(eq(userNotificationChannels.userId, userId));
    return rows.map((row) => ({ userId: row.userId, channel: row.channel as NotificationChannelRow["channel"], enabled: row.enabled, groups: { waiting: row.waitingEnabled, completed: row.completedEnabled, failures: row.failuresEnabled }, lastFailureAt: row.lastFailureAt }));
  }
  async upsert(input: NotificationChannelRow & { updatedAt: Date }) {
    await this.database.insert(userNotificationChannels).values({ userId: input.userId, channel: input.channel, enabled: input.enabled, waitingEnabled: input.groups.waiting, completedEnabled: input.groups.completed, failuresEnabled: input.groups.failures, lastFailureAt: input.lastFailureAt, updatedAt: input.updatedAt }).onConflictDoUpdate({ target: [userNotificationChannels.userId, userNotificationChannels.channel], set: { enabled: input.enabled, waitingEnabled: input.groups.waiting, completedEnabled: input.groups.completed, failuresEnabled: input.groups.failures, lastFailureAt: input.lastFailureAt, updatedAt: input.updatedAt } });
  }
  async setLastFailure(userId: string, channel: "email" | "telegram", at: Date | null) {
    await this.database.insert(userNotificationChannels).values({ userId, channel, lastFailureAt: at }).onConflictDoUpdate({ target: [userNotificationChannels.userId, userNotificationChannels.channel], set: { lastFailureAt: at, updatedAt: at ?? new Date() } });
  }
}
