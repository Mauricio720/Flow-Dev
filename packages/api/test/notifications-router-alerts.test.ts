import { afterEach, describe, expect, it } from "vitest";
import { createNotificationAlertPreferences } from "../src/application/services/notifications/notificationAlertPreferences";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { createNotificationSettingsService } from "../src/application/services/notifications/notificationSettingsService";
import { NotificationSettingsController } from "../src/controllers/notificationSettingsController";
import { DrizzleNotificationAlertsDao } from "../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleTelegramLinksDao } from "../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { createNotificationsRouter } from "../src/routers/notifications";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("notification alert preferences router", () => {
  it("V-05b/c stores preferences for the authenticated account only", async () => {
    const setup = await taskFixture();
    const alerts = new DrizzleNotificationAlertsDao(setup.database);
    const controller = new NotificationSettingsController(createNotificationSettingsService({ settings: new DrizzleNotificationSettingsDao(setup.database), deliveries: new DrizzleNotificationDeliveryDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }), alerts: createNotificationAlertPreferences({ alerts }), telegram: { configured: false, links: new DrizzleTelegramLinksDao(setup.database) }, configured: false, tokenSecret: "test" }));
    const router = createNotificationsRouter(controller);
    const ana = router.createCaller({ principal: { userId: setup.ownerId, sessionId: setup.sessionId }, requestId: "alerts-test" });
    const bia = router.createCaller({ principal: { userId: setup.readerId, sessionId: setup.sessionId }, requestId: "alerts-test" });
    expect((await ana.settings.get()).alerts).toEqual({ sound: true, highlight: true });
    expect(await ana.settings.updateAlerts({ sound: false })).toEqual({ sound: false, highlight: true });
    expect((await ana.settings.get()).alerts).toEqual({ sound: false, highlight: true });
    expect((await bia.settings.get()).alerts).toEqual({ sound: true, highlight: true });
  });

  it("V-05d rejects empty updates and anonymous callers", async () => {
    const setup = await taskFixture();
    const alerts = new DrizzleNotificationAlertsDao(setup.database);
    const controller = new NotificationSettingsController(createNotificationSettingsService({ settings: new DrizzleNotificationSettingsDao(setup.database), deliveries: new DrizzleNotificationDeliveryDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }), alerts: createNotificationAlertPreferences({ alerts }), telegram: { configured: false, links: new DrizzleTelegramLinksDao(setup.database) }, configured: false, tokenSecret: "test" }));
    const caller = createNotificationsRouter(controller).createCaller({ principal: { userId: setup.ownerId, sessionId: setup.sessionId }, requestId: "alerts-test" });
    const anonymous = createNotificationsRouter(controller).createCaller({ principal: null, requestId: "alerts-test" });
    await expect(caller.settings.updateAlerts({})).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(anonymous.settings.updateAlerts({ sound: false })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
