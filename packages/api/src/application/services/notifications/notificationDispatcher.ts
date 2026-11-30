import type { NotificationDeliveryDao, NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao } from "../../database/dao/notificationSettingsDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import type { EmailSender, OutgoingEmail } from "../../notifications/emailSender";
import type { NotificationRelevance } from "./notificationRelevance";
import { buildEventEmail } from "./notificationEmailEvent";
import { buildConfirmationEmail } from "./notificationEmailConfirmation";
import { nonceOf } from "./notificationConfirmationChecks";
import { confirmationToken, unsubscribeToken } from "./notificationTokens";
import { currentDestination, discardReason } from "./notificationDispatchChecks";
import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";
import { handleSendFailure } from "./notificationDispatchRetry";

type Log = (event: string, fields: Record<string, string | null>) => void;
type DispatcherInput = { deliveries: NotificationDeliveryDao; settings: NotificationSettingsDao; claims: IssueClaimDao; relevance: NotificationRelevance; sender: EmailSender; clock: () => Date; log: Log; configured: boolean; tokenSecret: string; baseUrl: string };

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
  const fields = { deliveryId: delivery.id, kind: delivery.kind, taskId: delivery.taskId };
  const reason = await discardReason(delivery, { claims: input.claims, settings: input.settings, relevance: input.relevance, configured: input.configured, tokenSecret: input.tokenSecret, now });
  if (reason) { await input.deliveries.markDiscarded(delivery.id, reason); input.log("notification_discarded", { ...fields, reason }); return false; }
  const settings = await input.settings.get(delivery.userId);
  const to = currentDestination(delivery, settings);
  if (!to) { await input.deliveries.markDiscarded(delivery.id, "no_address"); input.log("notification_discarded", { ...fields, reason: "no_address" }); return false; }
  const email = buildOutgoingEmail(delivery, to, input);
  let result: { providerId: string };
  try { result = await input.sender.send(email); }
  catch (error) {
    await handleSendFailure({ delivery, error, now, deliveries: input.deliveries, settings: input.settings, log: input.log });
    return false;
  }
  await input.deliveries.markSent({ id: delivery.id, at: now, providerId: result.providerId });
  await input.settings.clearLastFailure(delivery.userId);
  input.log("notification_sent", fields);
  return true;
}

function buildOutgoingEmail(delivery: NotificationDelivery, to: string, input: DispatcherInput): OutgoingEmail {
  const { baseUrl, tokenSecret } = input;
  if (delivery.kind === "address_confirmation") {
    const token = confirmationToken({ secret: tokenSecret, userId: delivery.userId, nonce: nonceOf(delivery) });
    const link = `${baseUrl}/settings/notifications/confirm?token=${encodeURIComponent(token)}`;
    return { to, ...buildConfirmationEmail({ link }), idempotencyKey: delivery.id };
  }
  const code = delivery.kind as NotificationEventCode;
  const content = delivery.content as { projectName: string; issueNumber: number; issueTitle: string; pullRequestUrl?: string };
  const links = { work: `${baseUrl}/projects/${delivery.projectId}/work/${delivery.taskId}`, settings: `${baseUrl}/settings/notifications`, unsubscribe: `${baseUrl}/notifications/unsubscribe?token=${encodeURIComponent(unsubscribeToken({ secret: tokenSecret, userId: delivery.userId }))}` };
  return { to, ...buildEventEmail({ code, content, links }), idempotencyKey: delivery.id };
}
