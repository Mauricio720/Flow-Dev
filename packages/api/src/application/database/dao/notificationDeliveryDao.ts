export type NotificationDelivery = { id: string; userId: string; taskId: string | null; projectId: string | null; channel: "email" | "telegram"; kind: string; occurrenceKey: string; refs: Record<string, unknown>; content: Record<string, unknown>; state: string; dueAt: Date; attempts: number; nextAttemptAt: Date; sentAt: Date | null; providerId: string | null; discardReason: string | null; lastError: string | null; createdAt: Date };
export type NewNotificationDelivery = Omit<NotificationDelivery, "id" | "state" | "attempts" | "sentAt" | "providerId" | "discardReason" | "lastError" | "createdAt" | "channel"> & { channel?: "email" | "telegram" };
export interface NotificationDeliveryDao {
  insertIgnoringDuplicate(input: NewNotificationDelivery): Promise<void>;
  claimDue(now: Date, limit: number): Promise<NotificationDelivery[]>;
  saveTelegramQuestionProgress(input: { id: string; chatId: string; questionKeys: string[] }): Promise<void>;
  markSent(input: { id: string; at: Date; providerId: string }): Promise<void>;
  markDiscarded(id: string, reason: string): Promise<void>;
  scheduleRetry(input: { id: string; attempts: number; nextAttemptAt: Date; lastError: string }): Promise<void>;
  markFailed(input: { id: string; attempts: number; lastError: string }): Promise<void>;
  discardPendingForChannel(userId: string, channel: "email" | "telegram", reason: string): Promise<void>;
  countConfirmationsSince(userId: string, since: Date): Promise<number>;
}
