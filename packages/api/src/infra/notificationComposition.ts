import { createNotificationDispatcher, type NotificationDispatcher } from "../application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../application/services/notifications/notificationRelevance";
import { DrizzleIssueClaimDao } from "./database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationDeliveryDao } from "./database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationRelevanceDao } from "./database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleNotificationSettingsDao } from "./database/dao/notifications/drizzleNotificationSettingsDao";
import { requireDatabase } from "./database/client";
import { ResendEmailSender } from "./notifications/resendEmailSender";
import { NotificationSettingsController } from "../controllers/notificationSettingsController";
import { createNotificationSettingsService } from "../application/services/notifications/notificationSettingsService";

export function notificationEmailConfigured(env = process.env) {
  return Boolean(env.RESEND_API_KEY && env.NOTIFICATION_EMAIL_FROM && env.BETTER_AUTH_SECRET);
}

export function createProductionNotificationDispatcher(): NotificationDispatcher {
  const database = requireDatabase();
  const apiKey = process.env.RESEND_API_KEY ?? "";
  const from = process.env.NOTIFICATION_EMAIL_FROM ?? "";
  const settings = new DrizzleNotificationSettingsDao(database);
  return createNotificationDispatcher({
    deliveries: new DrizzleNotificationDeliveryDao(database), settings,
    claims: new DrizzleIssueClaimDao(database),
    relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(database)),
    sender: new ResendEmailSender({ apiKey, from, apiUrl: process.env.RESEND_API_URL }),
    clock: () => new Date(), log: (event, fields) => process.stderr.write(`${JSON.stringify({ event, ...fields })}\n`),
    configured: notificationEmailConfigured(), tokenSecret: process.env.BETTER_AUTH_SECRET ?? "", baseUrl: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  });
}

export function createProductionNotificationSettingsController() {
  const database = requireDatabase();
  const settings = new DrizzleNotificationSettingsDao(database);
  const deliveries = new DrizzleNotificationDeliveryDao(database);
  return new NotificationSettingsController(createNotificationSettingsService({ settings, deliveries, configured: notificationEmailConfigured(), tokenSecret: process.env.BETTER_AUTH_SECRET ?? "" }));
}
