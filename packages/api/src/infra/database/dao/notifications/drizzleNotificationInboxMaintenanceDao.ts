import { and, asc, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { InboxPosition, NotificationInboxMaintenanceDao, NotificationInboxRecord } from "../../../../application/database/dao/notificationInboxDao";
import type { Database } from "../../client";
import { notificationInbox } from "../../schema";

export class DrizzleNotificationInboxMaintenanceDao implements NotificationInboxMaintenanceDao {
  constructor(private readonly database: Database) {}
  async listUnresolved({ kinds, after, limit }: { kinds: string[]; after?: InboxPosition; limit: number }) {
    const newer = after ? or(gt(notificationInbox.createdAt, after.createdAt), and(eq(notificationInbox.createdAt, after.createdAt), gt(notificationInbox.id, after.id))) : undefined;
    const rows = await this.database.select().from(notificationInbox).where(and(isNull(notificationInbox.resolvedAt), inArray(notificationInbox.kind, kinds), newer)).orderBy(asc(notificationInbox.createdAt), asc(notificationInbox.id)).limit(limit);
    return rows as NotificationInboxRecord[];
  }
  async resolve({ id, at, markRead }: { id: string; at: Date; markRead: boolean }) {
    const read = markRead ? { readAt: sql`coalesce(${notificationInbox.readAt}, ${at.toISOString()}::timestamptz)` } : {};
    await this.database.update(notificationInbox).set({ resolvedAt: at, ...read }).where(and(eq(notificationInbox.id, id), isNull(notificationInbox.resolvedAt)));
  }
  async deleteOlderThan(cutoff: Date, limit: number) {
    const expired = this.database.select({ id: notificationInbox.id }).from(notificationInbox).where(lt(notificationInbox.createdAt, cutoff)).orderBy(asc(notificationInbox.createdAt)).limit(limit);
    await this.database.delete(notificationInbox).where(inArray(notificationInbox.id, expired));
  }
}
