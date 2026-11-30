export type NotificationSettingsRow = { userId: string; email: string | null; emailConfirmedAt: Date | null; pendingEmail: string | null; pendingTokenHash: string | null; pendingExpiresAt: Date | null; unsubscribeTokenHash: string; enabled: boolean; waitingEnabled: boolean; completedEnabled: boolean; failuresEnabled: boolean; lastFailureAt: Date | null; updatedAt: Date };
export interface NotificationSettingsDao {
  get(userId: string): Promise<NotificationSettingsRow | null>;
  upsertPending(input: { userId: string; email: string; tokenHash: string; expiresAt: Date; unsubscribeTokenHash: string; at: Date }): Promise<void>;
  confirm(input: { userId: string; tokenHash: string; at: Date }): Promise<boolean>;
  updateSwitches(input: { userId: string; enabled?: boolean; waitingEnabled?: boolean; completedEnabled?: boolean; failuresEnabled?: boolean; at: Date }): Promise<void>;
  findByUnsubscribeHash(hash: string): Promise<NotificationSettingsRow | null>;
  setLastFailure(userId: string, at: Date): Promise<void>;
  clearLastFailure(userId: string): Promise<void>;
}
