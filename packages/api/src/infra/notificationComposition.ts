import { createNotificationDispatcher, type NotificationDispatcher } from "../application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../application/services/notifications/notificationRelevance";
import { DrizzleIssueClaimDao } from "./database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationDeliveryDao } from "./database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationRelevanceDao } from "./database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleNotificationSettingsDao } from "./database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleNotificationChannelsDao } from "./database/dao/notifications/drizzleNotificationChannelsDao";
import { requireDatabase } from "./database/client";
import { ResendEmailSender } from "./notifications/resendEmailSender";
import { createNotificationChannelPreferences } from "../application/services/notifications/notificationChannelPreferences";
import { DrizzleTelegramLinksDao } from "./database/dao/notifications/drizzleTelegramLinksDao";
import { TelegramBotClient } from "./notifications/telegramBotClient";
import { readTelegramConfig } from "./notifications/telegramConfig";
import { TelegramSender } from "./notifications/telegramSender";
import { DrizzleTelegramQuestionMessagesDao } from "./database/dao/notifications/drizzleTelegramQuestionMessagesDao";
import { DrizzleTelegramLinkCodesDao } from "./database/dao/notifications/drizzleTelegramLinkCodesDao";
import { DrizzleTelegramPollStateDao } from "./database/dao/notifications/drizzleTelegramPollStateDao";
import { createTelegramLinkService } from "../application/services/notifications/telegramLinkService";
import { createTelegramUpdateHandler } from "../application/services/notifications/telegramUpdateHandler";
import { createTelegramUpdateLoop } from "../application/services/notifications/telegramUpdateLoop";
import { TelegramAnswerService } from "../application/services/notifications/telegramAnswerService";
import { createSessionControllers } from "./sessionInteractionComposition";
import { DrizzleSessionRequestDao } from "./database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { TelegramResolutionSync } from "../application/services/notifications/telegramResolutionSync";

export function notificationEmailConfigured(env = process.env) {
  return Boolean(env.RESEND_API_KEY && env.NOTIFICATION_EMAIL_FROM && env.BETTER_AUTH_SECRET);
}

export function createProductionNotificationDispatcher(): NotificationDispatcher {
  const database = requireDatabase();
  const apiKey = process.env.RESEND_API_KEY ?? "";
  const from = process.env.NOTIFICATION_EMAIL_FROM ?? "";
  const settings = new DrizzleNotificationSettingsDao(database);
  const channelRecords = new DrizzleNotificationChannelsDao(database);
  const channelPreferences = createNotificationChannelPreferences({ channels: channelRecords });
  const telegramConfig = readTelegramConfig(process.env);
  const emailSender = new ResendEmailSender({ apiKey, from, apiUrl: process.env.RESEND_API_URL });
  return createNotificationDispatcher({
    deliveries: new DrizzleNotificationDeliveryDao(database), settings,
    claims: new DrizzleIssueClaimDao(database),
    relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(database)),
    sender: emailSender,
    channelSenders: { email: emailSender, ...(telegramConfig ? { telegram: new TelegramSender(new TelegramBotClient(telegramConfig), new DrizzleTelegramQuestionMessagesDao(database)) } : {}) },
    channels: channelPreferences,
    channelRecords,
    telegramLinks: new DrizzleTelegramLinksDao(database),
    channelConfigured: { email: notificationEmailConfigured(), telegram: Boolean(telegramConfig) },
    clock: () => new Date(), log: (event, fields) => process.stderr.write(`${JSON.stringify({ event, ...fields })}\n`),
    configured: notificationEmailConfigured(), tokenSecret: process.env.BETTER_AUTH_SECRET ?? "", baseUrl: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  });
}

export function telegramNotificationConfigured(env = process.env) {
  return Boolean(readTelegramConfig(env));
}

export function createProductionTelegramUpdateLoop(log: (event: string, fields?: Record<string, string | null>) => void, env = process.env) {
  const config = readTelegramConfig(env);
  if (!config) return null;
  const database = requireDatabase();
  const channelRecords = new DrizzleNotificationChannelsDao(database);
  const links = new DrizzleTelegramLinksDao(database);
  const client = new TelegramBotClient(config);
  const service = createTelegramLinkService({ codes: new DrizzleTelegramLinkCodesDao(database), links, channels: createNotificationChannelPreferences({ channels: channelRecords }), deliveries: new DrizzleNotificationDeliveryDao(database), username: config.username });
  const messages = new DrizzleTelegramQuestionMessagesDao(database);
  const answers = new TelegramAnswerService({ messages, requests: new DrizzleSessionRequestDao(database), sessions: new DrizzleTerminalSessionDao(database), controller: createSessionControllers(database, { machineBound: false }).requests, client, log });
  const handler = createTelegramUpdateHandler({ links, service, client, log, messages, answers });
  return createTelegramUpdateLoop({ client, state: new DrizzleTelegramPollStateDao(database), handler, log });
}

export function createProductionTelegramResolutionSync(log: (event: string, fields?: Record<string, string | null>) => void, env = process.env) {
  const config = readTelegramConfig(env);
  if (!config) return null;
  const database = requireDatabase();
  return new TelegramResolutionSync(new DrizzleTelegramQuestionMessagesDao(database), new TelegramBotClient(config), log);
}
