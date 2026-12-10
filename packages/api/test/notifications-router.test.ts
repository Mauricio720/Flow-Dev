import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { afterEach, describe, expect, it } from "vitest";
import { createNotificationSettingsService } from "../src/application/services/notifications/notificationSettingsService";
import { NotificationSettingsController } from "../src/controllers/notificationSettingsController";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { createNotificationAlertPreferences } from "../src/application/services/notifications/notificationAlertPreferences";
import { DrizzleNotificationAlertsDao } from "../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { DrizzleTelegramLinksDao } from "../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { createNotificationsRouter } from "../src/routers/notifications";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

describe("notifications settings router", () => {
  it("requires a session, scopes data to the caller and rejects user ids in input", async () => {
    const setup = await taskFixture();
    const controller = new NotificationSettingsController(createNotificationSettingsService({ settings: new DrizzleNotificationSettingsDao(setup.database), deliveries: new DrizzleNotificationDeliveryDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }), alerts: createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(setup.database) }), telegram: { configured: false, links: new DrizzleTelegramLinksDao(setup.database) }, configured: true, tokenSecret: TEST_TOKEN_SECRET }));
    const router = createNotificationsRouter(controller);
    const ana = router.createCaller({ principal: { userId: setup.ownerId, sessionId: setup.sessionId }, requestId: "notifications-test" });
    const bruno = router.createCaller({ principal: { userId: setup.readerId, sessionId: setup.sessionId }, requestId: "notifications-test" });
    const anonymous = router.createCaller({ principal: null, requestId: "notifications-test" });
    await ana.settings.saveEmail({ email: "ana@example.com" });
    expect(await bruno.settings.get()).toMatchObject({ state: "none", email: null, pendingEmail: null });
    await expect(anonymous.settings.get()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(ana.settings.saveEmail({ email: "other@example.com", userId: setup.readerId } as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("updates only the requested switch and reports missing provider configuration", async () => {
    const setup = await taskFixture();
    const settings = new DrizzleNotificationSettingsDao(setup.database);
    const channels = createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) });
    const alerts = createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(setup.database) });
    const controller = new NotificationSettingsController(createNotificationSettingsService({ settings, deliveries: new DrizzleNotificationDeliveryDao(setup.database), channels, alerts, telegram: { configured: false, links: new DrizzleTelegramLinksDao(setup.database) }, configured: true, tokenSecret: TEST_TOKEN_SECRET }));
    const caller = createNotificationsRouter(controller).createCaller({ principal: { userId: setup.ownerId }, requestId: "notifications-test" });
    await caller.settings.saveEmail({ email: "ana@example.com" });
    const view = await caller.settings.updateChannel({ channel: "email", groups: { completed: false } });
    expect(view.groups).toEqual({ waiting: true, completed: false, failures: true });
    const unavailable = createNotificationsRouter(new NotificationSettingsController(createNotificationSettingsService({ settings, deliveries: new DrizzleNotificationDeliveryDao(setup.database), channels, alerts, telegram: { configured: false, links: new DrizzleTelegramLinksDao(setup.database) }, configured: false, tokenSecret: TEST_TOKEN_SECRET }))).createCaller({ principal: { userId: setup.ownerId }, requestId: "notifications-test" });
    await expect(unavailable.settings.saveEmail({ email: "ana@example.com" })).rejects.toMatchObject({ code: "PRECONDITION_FAILED", message: "not_configured" });
  });
});
