import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsRow } from "../../database/dao/notificationSettingsDao";
import { confirmationToken, hashNotificationToken } from "./notificationTokens";

type ConfirmationCheckInput = { settings: NotificationSettingsRow | null; tokenSecret: string; now: Date };

export function confirmationDiscardReason(delivery: NotificationDelivery, input: ConfirmationCheckInput): string | null {
  const settings = input.settings;
  if (!settings?.pendingEmail || !settings.pendingTokenHash || !settings.pendingExpiresAt) return "no_address";
  if (settings.pendingTokenHash !== hashNotificationToken(confirmationToken({ secret: input.tokenSecret, userId: delivery.userId, nonce: nonceOf(delivery) }))) return "superseded";
  return settings.pendingExpiresAt.getTime() <= input.now.getTime() ? "expired" : null;
}

export function nonceOf(delivery: NotificationDelivery) {
  const nonce = delivery.refs.nonce;
  return typeof nonce === "string" ? nonce : "";
}
