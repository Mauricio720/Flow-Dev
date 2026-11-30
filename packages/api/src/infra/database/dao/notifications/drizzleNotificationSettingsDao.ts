import { and, eq, gt, sql } from "drizzle-orm";
import type { NotificationSettingsDao } from "../../../../application/database/dao/notificationSettingsDao";
import type { Database } from "../../client";
import { userNotificationSettings } from "../../schema";

export class DrizzleNotificationSettingsDao implements NotificationSettingsDao {
  constructor(private readonly database: Database) {}
  async get(userId: string) {
    const [row] = await this.database.select().from(userNotificationSettings).where(eq(userNotificationSettings.userId, userId)).limit(1);
    return row ?? null;
  }
  async upsertPending(input: { userId: string; email: string; tokenHash: string; expiresAt: Date; unsubscribeTokenHash: string; at: Date }) {
    await this.database.insert(userNotificationSettings).values({ userId: input.userId, pendingEmail: input.email, pendingTokenHash: input.tokenHash, pendingExpiresAt: input.expiresAt, unsubscribeTokenHash: input.unsubscribeTokenHash, updatedAt: input.at }).onConflictDoUpdate({ target: userNotificationSettings.userId, set: { pendingEmail: input.email, pendingTokenHash: input.tokenHash, pendingExpiresAt: input.expiresAt, unsubscribeTokenHash: input.unsubscribeTokenHash, updatedAt: input.at } });
  }
  async confirm(input: { userId: string; tokenHash: string; at: Date }) {
    const rows = await this.database.update(userNotificationSettings).set({ email: userNotificationSettings.pendingEmail, emailConfirmedAt: input.at, pendingEmail: null, pendingTokenHash: null, pendingExpiresAt: null, enabled: sql`case when ${userNotificationSettings.email} is null then true else ${userNotificationSettings.enabled} end`, waitingEnabled: sql`case when ${userNotificationSettings.email} is null then true else ${userNotificationSettings.waitingEnabled} end`, completedEnabled: sql`case when ${userNotificationSettings.email} is null then true else ${userNotificationSettings.completedEnabled} end`, failuresEnabled: sql`case when ${userNotificationSettings.email} is null then true else ${userNotificationSettings.failuresEnabled} end`, updatedAt: input.at }).where(and(eq(userNotificationSettings.userId, input.userId), eq(userNotificationSettings.pendingTokenHash, input.tokenHash), gt(userNotificationSettings.pendingExpiresAt, input.at))).returning({ userId: userNotificationSettings.userId });
    return rows.length > 0;
  }
  async updateSwitches(input: { userId: string; enabled?: boolean; waitingEnabled?: boolean; completedEnabled?: boolean; failuresEnabled?: boolean; at: Date }) {
    await this.database.update(userNotificationSettings).set({ enabled: input.enabled, waitingEnabled: input.waitingEnabled, completedEnabled: input.completedEnabled, failuresEnabled: input.failuresEnabled, updatedAt: input.at }).where(eq(userNotificationSettings.userId, input.userId));
  }
  async findByUnsubscribeHash(hash: string) {
    const [row] = await this.database.select().from(userNotificationSettings).where(eq(userNotificationSettings.unsubscribeTokenHash, hash)).limit(1);
    return row ?? null;
  }
  async setLastFailure(userId: string, at: Date) { await this.database.update(userNotificationSettings).set({ lastFailureAt: at }).where(eq(userNotificationSettings.userId, userId)); }
  async clearLastFailure(userId: string) { await this.database.update(userNotificationSettings).set({ lastFailureAt: null }).where(eq(userNotificationSettings.userId, userId)); }
}
