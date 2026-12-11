import { createNotificationChannelPreferences } from "../../src/application/services/notifications/notificationChannelPreferences";
import { createNotificationSettingsService } from "../../src/application/services/notifications/notificationSettingsService";
import { createNotificationAlertPreferences } from "../../src/application/services/notifications/notificationAlertPreferences";
import { createTelegramAccountService } from "../../src/application/services/notifications/telegramAccountService";
import { createTelegramLinkService } from "../../src/application/services/notifications/telegramLinkService";
import { NotificationSettingsController } from "../../src/controllers/notificationSettingsController";
import { NotificationTelegramController } from "../../src/controllers/notificationTelegramController";
import { DrizzleNotificationChannelsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationAlertsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { DrizzleNotificationDeliveryDao } from "../../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleTelegramLinkCodesDao } from "../../src/infra/database/dao/notifications/drizzleTelegramLinkCodesDao";
import { DrizzleTelegramLinksDao } from "../../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { createNotificationsRouter } from "../../src/routers/notifications";
import type { taskFixture } from "../task-api-support";
import { TEST_TOKEN_SECRET } from "./notificationTokenSecret";

export const LINK_NOW = new Date("2026-12-08T12:00:00.000Z");
type Setup = Awaited<ReturnType<typeof taskFixture>>;
type Options = { configured?: boolean; log?: (event: string) => void };

export function channelsCaller(setup: Setup, userId: string | null, { configured = true, log = () => {} }: Options = {}) {
  const channels = createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database), clock: () => LINK_NOW });
  const links = new DrizzleTelegramLinksDao(setup.database);
  const deliveries = new DrizzleNotificationDeliveryDao(setup.database);
  const settings = createNotificationSettingsService({ settings: new DrizzleNotificationSettingsDao(setup.database), deliveries, channels, alerts: createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(setup.database), clock: () => LINK_NOW }), telegram: { configured, links }, configured: true, tokenSecret: TEST_TOKEN_SECRET });
  const linkService = createTelegramLinkService({ codes: new DrizzleTelegramLinkCodesDao(setup.database), links, channels, deliveries, username: "flow_bot", clock: () => LINK_NOW });
  const account = createTelegramAccountService({ linkService, links, configured, log });
  const router = createNotificationsRouter(new NotificationSettingsController(settings), undefined, new NotificationTelegramController(account, settings));
  return router.createCaller({ principal: userId ? { userId, sessionId: setup.sessionId } : null, requestId: "channels-test" });
}
