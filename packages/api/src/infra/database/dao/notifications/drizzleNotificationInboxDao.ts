import { and, desc, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import type { InboxPageQuery, NewNotificationInbox, NotificationInboxDao, NotificationInboxReaderDao, NotificationInboxRecord } from "../../../../application/database/dao/notificationInboxDao";
import type { Database } from "../../client";
import { notificationInbox } from "../../schema";

const unreadOf = (userId: string) => and(eq(notificationInbox.userId, userId), isNull(notificationInbox.readAt));

export class DrizzleNotificationInboxDao implements NotificationInboxDao, NotificationInboxReaderDao {
  constructor(private readonly database: Database) {}
  async insertIfAbsent(input: NewNotificationInbox) {
    await this.database.insert(notificationInbox).values(input).onConflictDoNothing({ target: [notificationInbox.userId, notificationInbox.occurrenceKey] });
  }
  async list({ userId, since, after, limit }: InboxPageQuery) {
    const older = after ? or(lt(notificationInbox.createdAt, after.createdAt), and(eq(notificationInbox.createdAt, after.createdAt), lt(notificationInbox.id, after.id))) : undefined;
    const rows = await this.database.select().from(notificationInbox).where(and(eq(notificationInbox.userId, userId), gte(notificationInbox.createdAt, since), older)).orderBy(desc(notificationInbox.createdAt), desc(notificationInbox.id)).limit(limit);
    return rows as NotificationInboxRecord[];
  }
  async countUnread(userId: string, since: Date) {
    const [result] = await this.database.select({ count: sql<number>`count(*)::int` }).from(notificationInbox).where(and(unreadOf(userId), gte(notificationInbox.createdAt, since)));
    return result?.count ?? 0;
  }
  async latestUnread(userId: string, since: Date) {
    const [row] = await this.database.select().from(notificationInbox).where(and(unreadOf(userId), gte(notificationInbox.createdAt, since))).orderBy(desc(notificationInbox.createdAt), desc(notificationInbox.id)).limit(1);
    return row ? row as NotificationInboxRecord : null;
  }
  async markRead({ userId, id, at }: { userId: string; id: string; at: Date }) {
    const owned = and(eq(notificationInbox.userId, userId), eq(notificationInbox.id, id));
    const updated = await this.database.update(notificationInbox).set({ readAt: at }).where(and(owned, isNull(notificationInbox.readAt))).returning({ id: notificationInbox.id });
    if (updated.length > 0) return updated.length;
    const [existing] = await this.database.select({ id: notificationInbox.id }).from(notificationInbox).where(owned).limit(1);
    return existing ? 0 : null;
  }
  async markAllRead(userId: string, at: Date) {
    const updated = await this.database.update(notificationInbox).set({ readAt: at }).where(unreadOf(userId)).returning({ id: notificationInbox.id });
    return updated.length;
  }
}
