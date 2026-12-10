import { createNotificationDispatcher } from "../../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../../src/application/services/notifications/notificationRelevance";
import { createNotificationSettingsService } from "../../src/application/services/notifications/notificationSettingsService";
import { createNotificationAlertPreferences } from "../../src/application/services/notifications/notificationAlertPreferences";
import { DrizzleIssueClaimDao } from "../../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationDeliveryDao } from "../../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationRelevanceDao } from "../../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleNotificationSettingsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleNotificationChannelsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationAlertsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { createNotificationChannelPreferences } from "../../src/application/services/notifications/notificationChannelPreferences";
import { DrizzleTelegramLinksDao } from "../../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import type { OutgoingEmail } from "../../src/application/notifications/emailSender";
import { InMemoryEmailSender } from "./inMemoryEmailSender";
import { TEST_TOKEN_SECRET } from "./notificationTokenSecret";
import type { taskFixture } from "../task-api-support";

type Setup = Awaited<ReturnType<typeof taskFixture>>;
const LINK_TOKEN_PATTERN = /token=([0-9a-f]{64})/;

export function settingsService(setup: Setup, clock: () => Date, nonces: string[] = []) {
  return createNotificationSettingsService({ settings: new DrizzleNotificationSettingsDao(setup.database), deliveries: new DrizzleNotificationDeliveryDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database), clock }), alerts: createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(setup.database), clock }), clock, telegram: { configured: false, links: new DrizzleTelegramLinksDao(setup.database) }, configured: true, tokenSecret: TEST_TOKEN_SECRET, generateNonce: () => nonces.shift()! });
}

export function mailDispatcher(setup: Setup, sender: InMemoryEmailSender, clock: () => Date) {
  return createNotificationDispatcher({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), settings: new DrizzleNotificationSettingsDao(setup.database), claims: new DrizzleIssueClaimDao(setup.database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender, clock, log: () => {}, configured: true, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
}

export async function deliverMail(setup: Setup, clock: () => Date) {
  const sender = new InMemoryEmailSender();
  await mailDispatcher(setup, sender, clock).tick();
  return sender.sent;
}

export function linkToken(email: OutgoingEmail) {
  return LINK_TOKEN_PATTERN.exec(email.text)![1]!;
}
