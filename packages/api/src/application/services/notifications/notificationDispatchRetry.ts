import type { NotificationDeliveryDao, NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";
import { EmailSendError } from "../../notifications/emailSender";
import type { NotificationChannelsDao } from "../../database/dao/notificationChannelsDao";
import { TelegramClientError } from "../../notifications/telegramClientError";
import type { ChannelSendFailure } from "../../notifications/channelSender";
import { UnbuildableMessageError } from "../../notifications/unbuildableMessageError";
import { recordLastFailure } from "./notificationLastFailure";

type RetryInput = { delivery: NotificationDelivery; error: unknown; now: Date; deliveries: NotificationDeliveryDao; settings: NotificationSettingsDao; channels?: NotificationChannelsDao; log: (event: string, fields: Record<string, string | null>) => void };

export async function handleSendFailure(input: RetryInput) {
  const failure = sendFailure(input.error);
  const attempts = input.delivery.attempts + 1;
  const fields = { deliveryId: input.delivery.id, kind: input.delivery.kind, taskId: input.delivery.taskId, channel: input.delivery.channel };
  if (failure.transient && attempts < 3) {
    const delayMs = retryDelay(attempts, failure.retryAfterSeconds);
    const nextAttemptAt = new Date(input.now.getTime() + delayMs);
    await input.deliveries.scheduleRetry({ id: input.delivery.id, attempts, nextAttemptAt, lastError: failure.code });
    input.log("notification_retry", { ...fields, code: failure.code });
    return;
  }
  await input.deliveries.markFailed({ id: input.delivery.id, attempts, lastError: failure.code });
  await recordLastFailure({ settings: input.settings, channels: input.channels }, { userId: input.delivery.userId, channel: input.delivery.channel, at: input.now });
  input.log("notification_failed", { ...fields, code: failure.code });
}

function sendFailure(error: unknown): ChannelSendFailure {
  if (error instanceof UnbuildableMessageError) return error.failure;
  if (error instanceof EmailSendError) return error.failure;
  if (!(error instanceof TelegramClientError) || error.failure.code === "conflict") return { code: "network", transient: true };
  if (error.failure.code === "bad_format") return { code: "rejected", transient: false };
  return error.failure;
}

function retryDelay(attempts: number, retryAfterSeconds?: number) {
  if (retryAfterSeconds !== undefined) return retryAfterSeconds * 1000;
  return attempts === 1 ? 60_000 : 5 * 60_000;
}
