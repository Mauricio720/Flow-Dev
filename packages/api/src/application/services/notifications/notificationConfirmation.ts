import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";
import { confirmationToken, hashNotificationToken, unsubscribeToken } from "./notificationTokens";

type ConfirmationInput = { settings: NotificationSettingsDao; deliveries: NotificationDeliveryDao; clock: () => Date; generateNonce: () => string; tokenSecret: string };
const CONFIRMATION_TTL_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const MAX_CONFIRMATIONS_PER_HOUR = 5;

export async function queueConfirmation(input: ConfirmationInput, userId: string, email: string) {
  const now = input.clock();
  if (await input.deliveries.countConfirmationsSince(userId, new Date(now.getTime() - RATE_LIMIT_WINDOW_MS)) >= MAX_CONFIRMATIONS_PER_HOUR) throw new Error("too_many_requests");
  const nonce = input.generateNonce();
  const secret = input.tokenSecret;
  const tokenHash = hashNotificationToken(confirmationToken({ secret, userId, nonce }));
  await input.settings.upsertPending({ userId, email, tokenHash, expiresAt: new Date(now.getTime() + CONFIRMATION_TTL_MS), unsubscribeTokenHash: hashNotificationToken(unsubscribeToken({ secret, userId })), at: now });
  await input.deliveries.insertIgnoringDuplicate({ userId, taskId: null, projectId: null, kind: "address_confirmation", occurrenceKey: `address_confirmation:${userId}:${nonce}`, refs: { nonce }, content: {}, dueAt: now, nextAttemptAt: now });
}

export async function confirmAddress(settings: NotificationSettingsDao, userId: string, token: string, at: Date) {
  return settings.confirm({ userId, tokenHash: hashNotificationToken(token), at });
}
