import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { NotificationDeliveryDao, NewNotificationDelivery, NotificationDelivery } from "../../../../application/database/dao/notificationDeliveryDao";
import type { Database } from "../../client";
import { notificationDeliveries } from "../../schema";

const CLAIM_LEASE_MS = 5 * 60 * 1000;

export class DrizzleNotificationDeliveryDao implements NotificationDeliveryDao {
  constructor(private readonly database: Database) {}
  async insertIgnoringDuplicate(input: NewNotificationDelivery) {
    await this.database.insert(notificationDeliveries).values(input).onConflictDoNothing({ target: [notificationDeliveries.channel, notificationDeliveries.occurrenceKey] });
  }
  async claimDue(now: Date, limit: number) {
    return this.database.transaction(async (tx) => {
      const due = await tx.select({ id: notificationDeliveries.id }).from(notificationDeliveries).where(and(eq(notificationDeliveries.state, "pending"), lte(notificationDeliveries.nextAttemptAt, now))).orderBy(notificationDeliveries.nextAttemptAt).limit(limit).for("update", { skipLocked: true });
      if (due.length === 0) return [];
      const leaseUntil = new Date(now.getTime() + CLAIM_LEASE_MS);
      const claimed = await tx.update(notificationDeliveries).set({ nextAttemptAt: leaseUntil }).where(inArray(notificationDeliveries.id, due.map((row) => row.id))).returning();
      return claimed.sort((first, second) => first.createdAt.getTime() - second.createdAt.getTime()) as unknown as NotificationDelivery[];
    });
  }
  async saveTelegramQuestionProgress(input: { id: string; chatId: string; questionKeys: string[] }) {
    const progress = JSON.stringify({ chatId: input.chatId, questionKeys: input.questionKeys });
    await this.database.update(notificationDeliveries).set({ refs: sql`jsonb_set(${notificationDeliveries.refs}, '{telegramQuestionProgress}', ${progress}::jsonb, true)` }).where(eq(notificationDeliveries.id, input.id));
  }
  async markSent(input: { id: string; at: Date; providerId: string }) {
    await this.database.update(notificationDeliveries).set({ state: "sent", sentAt: input.at, providerId: input.providerId, lastError: null }).where(eq(notificationDeliveries.id, input.id));
  }
  async markDiscarded(id: string, reason: string) {
    await this.database.update(notificationDeliveries).set({ state: "discarded", discardReason: reason }).where(eq(notificationDeliveries.id, id));
  }
  async scheduleRetry(input: { id: string; attempts: number; nextAttemptAt: Date; lastError: string }) {
    await this.database.update(notificationDeliveries).set({ attempts: input.attempts, nextAttemptAt: input.nextAttemptAt, lastError: input.lastError }).where(eq(notificationDeliveries.id, input.id));
  }
  async markFailed(input: { id: string; attempts: number; lastError: string }) {
    await this.database.update(notificationDeliveries).set({ state: "failed", attempts: input.attempts, lastError: input.lastError }).where(eq(notificationDeliveries.id, input.id));
  }
  async discardPendingForChannel(userId: string, channel: "email" | "telegram", reason: string) {
    await this.database.update(notificationDeliveries).set({ state: "discarded", discardReason: reason }).where(and(eq(notificationDeliveries.userId, userId), eq(notificationDeliveries.channel, channel), eq(notificationDeliveries.state, "pending")));
  }
  async countConfirmationsSince(userId: string, since: Date) {
    const [result] = await this.database.select({ count: sql<number>`count(*)::int` }).from(notificationDeliveries).where(and(eq(notificationDeliveries.userId, userId), eq(notificationDeliveries.kind, "address_confirmation"), gte(notificationDeliveries.createdAt, since)));
    return result?.count ?? 0;
  }
}
