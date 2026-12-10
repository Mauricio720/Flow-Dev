export type NewNotificationInbox = { userId: string; taskId: string; projectId: string; kind: string; occurrenceKey: string; refs: Record<string, unknown>; content: Record<string, unknown>; createdAt: Date };
export type NotificationInboxRecord = { id: string; userId: string; taskId: string | null; projectId: string | null; kind: string; occurrenceKey: string; refs: Record<string, unknown>; content: Record<string, unknown>; createdAt: Date; readAt: Date | null; resolvedAt: Date | null };
export type InboxPosition = { createdAt: Date; id: string };
export type InboxPageQuery = { userId: string; since: Date; after?: InboxPosition; limit: number };

export interface NotificationInboxDao {
  insertIfAbsent(input: NewNotificationInbox): Promise<void>;
}

export interface NotificationInboxReaderDao {
  list(query: InboxPageQuery): Promise<NotificationInboxRecord[]>;
  countUnread(userId: string, since: Date): Promise<number>;
  latestUnread(userId: string, since: Date): Promise<NotificationInboxRecord | null>;
  markRead(input: { userId: string; id: string; at: Date }): Promise<number | null>;
  markAllRead(userId: string, at: Date): Promise<number>;
}

export interface NotificationInboxMaintenanceDao {
  listUnresolved(query: { kinds: string[]; after?: InboxPosition; limit: number }): Promise<NotificationInboxRecord[]>;
  resolve(input: { id: string; at: Date; markRead: boolean }): Promise<void>;
  deleteOlderThan(cutoff: Date, limit: number): Promise<void>;
}
