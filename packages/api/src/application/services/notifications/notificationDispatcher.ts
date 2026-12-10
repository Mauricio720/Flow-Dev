import type { NotificationDeliveryDao, NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import type { EmailSender, OutgoingEmail } from "../../notifications/emailSender";
import type { ChannelMessage, ChannelSender } from "../../notifications/channelSender";
import { UnbuildableMessageError } from "../../notifications/unbuildableMessageError";
import type { NotificationChannelPreferences } from "./notificationChannelPreferences";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { NotificationChannelsDao } from "../../database/dao/notificationChannelsDao";
import type { NotificationRelevance } from "./notificationRelevance";
import { createTelegramQuestionProgress } from "./telegramQuestionProgress";
import { buildTelegramNotice } from "./telegramMessageNotice";
import type { NotificationDetail } from "./workNotificationRecorder";
import { buildEventEmail } from "./notificationEmailEvent";
import { buildConfirmationEmail } from "./notificationEmailConfirmation";
import { nonceOf } from "./notificationConfirmationChecks";
import { confirmationToken, unsubscribeToken } from "./notificationTokens";
import { currentDestination, discardReason } from "./notificationDispatchChecks";
import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";
import { handleSendFailure } from "./notificationDispatchRetry";
import { recordLastFailure } from "./notificationLastFailure";

type Log = (event: string, fields: Record<string, string | null>) => void;
type DispatcherInput = { deliveries: NotificationDeliveryDao; settings: NotificationSettingsDao; claims: IssueClaimDao; relevance: NotificationRelevance; sender: EmailSender; channelSenders?: Partial<Record<"email" | "telegram", ChannelSender>>; channels?: NotificationChannelPreferences; channelRecords?: NotificationChannelsDao; telegramLinks?: TelegramLinksDao; channelConfigured?: { email: boolean; telegram: boolean }; clock: () => Date; log: Log; configured: boolean; tokenSecret: string; baseUrl: string };

export function createNotificationDispatcher(input: DispatcherInput) {
  return { tick: async () => {
    const now = input.clock();
    const due = await input.deliveries.claimDue(now, 20);
    let sent = 0;
    for (const delivery of due) if (await processDelivery(delivery, input, now)) sent += 1;
    return sent;
  } };
}

export type NotificationDispatcher = ReturnType<typeof createNotificationDispatcher>;

async function processDelivery(delivery: NotificationDelivery, input: DispatcherInput, now: Date) {
  const fields = { deliveryId: delivery.id, kind: delivery.kind, taskId: delivery.taskId, channel: delivery.channel };
  const telegramConfigured = input.channelConfigured?.telegram ?? input.configured;
  const link = delivery.channel === "telegram" && telegramConfigured ? await input.telegramLinks?.findByUser(delivery.userId) : null;
  const reason = await discardReason(delivery, { claims: input.claims, settings: input.settings, channels: input.channels, relevance: input.relevance, configured: input.configured, channelConfigured: input.channelConfigured, telegramLinked: Boolean(link), tokenSecret: input.tokenSecret, now });
  if (reason) { await input.deliveries.markDiscarded(delivery.id, reason); input.log("notification_discarded", { ...fields, reason }); return false; }
  const settings = await input.settings.get(delivery.userId);
  const to = delivery.channel === "telegram" ? (link ? String(link.chatId) : null) : currentDestination(delivery, settings);
  if (!to) { await input.deliveries.markDiscarded(delivery.id, "no_address"); input.log("notification_discarded", { ...fields, reason: "no_address" }); return false; }
  let message: ChannelMessage;
  let result: { providerId: string; formatFallback?: boolean };
  try {
    message = buildOutgoingMessage(delivery, to, input);
    result = await senderFor(delivery, input).send(message);
  } catch (error) {
    await handleSendFailure({ delivery, error, now, deliveries: input.deliveries, settings: input.settings, channels: input.channelRecords, log: input.log });
    return false;
  }
  await input.deliveries.markSent({ id: delivery.id, at: now, providerId: result.providerId });
  await recordLastFailure({ settings: input.settings, channels: input.channelRecords }, { userId: delivery.userId, channel: delivery.channel, at: null });
  if (result.formatFallback) input.log("telegram_format_fallback", { code: message.telegram?.code ?? null });
  input.log("notification_sent", fields);
  return true;
}

function buildOutgoingMessage(delivery: NotificationDelivery, to: string, input: DispatcherInput): ChannelMessage {
  try {
    if (delivery.channel === "telegram") return buildOutgoingTelegram(delivery, to, input);
    return buildOutgoingEmail(delivery, to, input);
  } catch {
    throw new UnbuildableMessageError();
  }
}

function buildOutgoingEmail(delivery: NotificationDelivery, to: string, input: DispatcherInput): OutgoingEmail {
  const { baseUrl, tokenSecret } = input;
  if (delivery.kind === "address_confirmation") {
    const token = confirmationToken({ secret: tokenSecret, userId: delivery.userId, nonce: nonceOf(delivery) });
    const link = `${baseUrl}/settings/notifications/confirm?token=${encodeURIComponent(token)}`;
    return { to, ...buildConfirmationEmail({ link }), idempotencyKey: delivery.id };
  }
  const code = delivery.kind as NotificationEventCode;
  const content = delivery.content as { projectName: string; issueNumber: number; issueTitle: string; pullRequestUrl?: string; detail?: { kind: "text"; text: string } };
  const links = { work: `${baseUrl}/projects/${delivery.projectId}/work/${delivery.taskId}`, settings: `${baseUrl}/settings/notifications`, unsubscribe: `${baseUrl}/notifications/unsubscribe?token=${encodeURIComponent(unsubscribeToken({ secret: tokenSecret, userId: delivery.userId }))}` };
  return { to, ...buildEventEmail({ code, content, links }), idempotencyKey: delivery.id };
}

function buildOutgoingTelegram(delivery: NotificationDelivery, to: string, input: DispatcherInput): ChannelMessage {
  const code = delivery.kind as NotificationEventCode;
  const content = delivery.content as { projectName: string; issueNumber: number; issueTitle: string; pullRequestUrl?: string; detail?: NotificationDetail };
  const workUrl = `${input.baseUrl}/projects/${delivery.projectId}/work/${delivery.taskId}`;
  const text = buildTelegramNotice({ code, content, workUrl }).text;
  return { to, subject: "", html: text.html, text: text.plain, idempotencyKey: delivery.id, telegram: { code, userId: delivery.userId, detail: content.detail, questionProgress: createTelegramQuestionProgress(delivery, input.deliveries, to), work: { projectName: content.projectName, issueNumber: content.issueNumber, issueTitle: content.issueTitle, workUrl } } };
}

function senderFor(delivery: NotificationDelivery, input: DispatcherInput): ChannelSender {
  return input.channelSenders?.[delivery.channel] ?? input.sender;
}
