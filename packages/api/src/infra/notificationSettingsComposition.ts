import { createNotificationChannelPreferences } from "../application/services/notifications/notificationChannelPreferences";
import { createNotificationAlertPreferences } from "../application/services/notifications/notificationAlertPreferences";
import { createNotificationSettingsService } from "../application/services/notifications/notificationSettingsService";
import { createTelegramAccountService } from "../application/services/notifications/telegramAccountService";
import { createTelegramLinkService } from "../application/services/notifications/telegramLinkService";
import { NotificationSettingsController } from "../controllers/notificationSettingsController";
import { NotificationTelegramController } from "../controllers/notificationTelegramController";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleNotificationChannelsDao } from "./database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationAlertsDao } from "./database/dao/notifications/drizzleNotificationAlertsDao";
import { DrizzleNotificationDeliveryDao } from "./database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "./database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleTelegramLinkCodesDao } from "./database/dao/notifications/drizzleTelegramLinkCodesDao";
import { DrizzleTelegramLinksDao } from "./database/dao/notifications/drizzleTelegramLinksDao";
import { notificationEmailConfigured } from "./notificationComposition";
import { readTelegramConfig } from "./notifications/telegramConfig";

function settingsServiceFor(database: Database) {
  const channels = createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(database) });
  const telegram = { configured: Boolean(readTelegramConfig(process.env)), links: new DrizzleTelegramLinksDao(database) };
  return createNotificationSettingsService({ settings: new DrizzleNotificationSettingsDao(database), deliveries: new DrizzleNotificationDeliveryDao(database), channels, alerts: createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(database) }), telegram, configured: notificationEmailConfigured(), tokenSecret: process.env.BETTER_AUTH_SECRET ?? "" });
}

export function createProductionNotificationSettingsController() {
  return new NotificationSettingsController(settingsServiceFor(requireDatabase()));
}

export function createProductionNotificationTelegramController() {
  const database = requireDatabase();
  const config = readTelegramConfig(process.env);
  const links = new DrizzleTelegramLinksDao(database);
  const channels = createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(database) });
  const linkService = createTelegramLinkService({ codes: new DrizzleTelegramLinkCodesDao(database), links, channels, deliveries: new DrizzleNotificationDeliveryDao(database), username: config?.username ?? "" });
  const account = createTelegramAccountService({ linkService, links, configured: Boolean(config), log: (event) => process.stderr.write(`${JSON.stringify({ event })}\n`) });
  return new NotificationTelegramController(account, settingsServiceFor(database));
}
