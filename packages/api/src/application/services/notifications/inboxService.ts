import type { InboxPosition, NotificationInboxReaderDao } from "../../database/dao/notificationInboxDao";
import { decodeCursor, encodeCursor } from "../../pagination/cursor";
import { toInboxItem } from "./inboxListMapping";
import { inboxCutoff } from "./inboxRetention";

const INBOX_PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class NotificationInboxError extends Error {
  constructor(readonly reason: "not_found" | "invalid_cursor") { super(reason); }
}

export function createNotificationInboxService({ inbox, clock = () => new Date() }: { inbox: NotificationInboxReaderDao; clock?: () => Date }) {
  return {
    unreadCount: async (userId: string) => ({ count: await inbox.countUnread(userId, inboxCutoff(clock())) }),
    list: async (userId: string, cursor?: string) => {
      const after = cursor === undefined ? undefined : readPosition(cursor);
      const rows = await inbox.list({ userId, since: inboxCutoff(clock()), after, limit: INBOX_PAGE_SIZE + 1 });
      const page = rows.slice(0, INBOX_PAGE_SIZE);
      const last = rows.length > INBOX_PAGE_SIZE ? page.at(-1) : undefined;
      return { items: page.map(toInboxItem), nextCursor: last ? encodeCursor({ key: last.createdAt.toISOString(), id: last.id }) : null };
    },
    markRead: async (userId: string, id: string) => {
      const count = await inbox.markRead({ userId, id, at: clock() });
      if (count === null) throw new NotificationInboxError("not_found");
      return { count };
    },
    markAllRead: async (userId: string) => ({ count: await inbox.markAllRead(userId, clock()) }),
  };
}

export type NotificationInboxService = ReturnType<typeof createNotificationInboxService>;

function readPosition(value: string): InboxPosition {
  const cursor = decodeCursor(value);
  const createdAt = new Date(cursor?.key ?? "");
  if (!cursor?.id || !UUID.test(cursor.id) || Number.isNaN(createdAt.getTime())) throw new NotificationInboxError("invalid_cursor");
  return { createdAt, id: cursor.id };
}
