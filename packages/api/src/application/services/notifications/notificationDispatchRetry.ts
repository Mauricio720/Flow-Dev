import type { NotificationDeliveryDao, NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";
import { EmailSendError } from "../../notifications/emailSender";

type RetryInput = { delivery: NotificationDelivery; error: unknown; now: Date; deliveries: NotificationDeliveryDao; settings: NotificationSettingsDao; log: (event: string, fields: Record<string, string | null>) => void };

export async function handleSendFailure(input: RetryInput) {
  const failure = input.error instanceof EmailSendError ? input.error.failure : { code: "network", transient: true } as const;
  const attempts = input.delivery.attempts + 1;
  const fields = { deliveryId: input.delivery.id, kind: input.delivery.kind, taskId: input.delivery.taskId };
  if (failure.transient && attempts < 3) {
    const delayMs = attempts === 1 ? 60_000 : 5 * 60_000;
    const nextAttemptAt = new Date(input.now.getTime() + delayMs);
    await input.deliveries.scheduleRetry({ id: input.delivery.id, attempts, nextAttemptAt, lastError: failure.code });
    input.log("notification_retry", { ...fields, code: failure.code });
    return;
  }
  await input.deliveries.markFailed({ id: input.delivery.id, attempts, lastError: failure.code });
  await input.settings.setLastFailure(input.delivery.userId, input.now);
  input.log("notification_failed", { ...fields, code: failure.code });
}
