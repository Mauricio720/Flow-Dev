import { describe, expect, it } from "vitest";
import { unsubscribeToken } from "../src/application/services/notifications/notificationTokens";
import { NotificationSettingsController } from "../src/controllers/notificationSettingsController";
import { userNotificationChannels, userNotificationSettings } from "../src/infra/database/schema";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { createNotificationsRouter } from "../src/routers/notifications";
import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { settingsService } from "./support/notificationMail";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const time0 = new Date(Date.now() + 10_000);

async function seeded(setup: Awaited<ReturnType<typeof taskFixture>>) {
  const service = settingsService(setup, () => time0, ["unsubscribe-nonce"]);
  await service.saveEmail(setup.ownerId, "ana@example.com");
  await service.updateChannel(setup.ownerId, { channel: "email", groups: { waiting: false, failures: false } });
  const channels = createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database), clock: () => time0 });
  await channels.updateChannel(setup.ownerId, { channel: "app", enabled: true, groups: { completed: false } });
  await channels.updateChannel(setup.ownerId, { channel: "telegram", enabled: true, groups: { failures: false } });
  await setup.database.update(userNotificationSettings).set({ email: "ana@example.com", emailConfirmedAt: time0, pendingEmail: null, pendingTokenHash: null, pendingExpiresAt: null, waitingEnabled: false, failuresEnabled: false });
  return createNotificationsRouter(new NotificationSettingsController(service)).createCaller({ principal: null, requestId: "unsubscribe-test" });
}

describe("notifications.unsubscribe", () => {
  it("disables notifications without login using the raw link token and preserves group choices", async () => {
    const setup = await taskFixture();
    try {
      const caller = await seeded(setup);
      expect(await caller.unsubscribe({ token: unsubscribeToken({ secret: TEST_TOKEN_SECRET, userId: setup.ownerId }) })).toEqual({ done: true });
      const rows = await setup.database.select().from(userNotificationChannels);
      expect(rows.map(({ channel, enabled, waitingEnabled, completedEnabled, failuresEnabled }) => ({ channel, enabled, waitingEnabled, completedEnabled, failuresEnabled })).sort((first, second) => first.channel.localeCompare(second.channel))).toEqual([
        { channel: "app", enabled: true, waitingEnabled: true, completedEnabled: false, failuresEnabled: true },
        { channel: "email", enabled: false, waitingEnabled: false, completedEnabled: true, failuresEnabled: false },
        { channel: "telegram", enabled: true, waitingEnabled: true, completedEnabled: true, failuresEnabled: false },
      ]);
    } finally { await closeTaskFixture(); }
  });

  it("rejects the stored hash and unknown tokens without changing settings", async () => {
    const setup = await taskFixture();
    try {
      const caller = await seeded(setup);
      const [stored] = await setup.database.select().from(userNotificationSettings);
      await expect(caller.unsubscribe({ token: stored!.unsubscribeTokenHash })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "invalid_link" });
      await expect(caller.unsubscribe({ token: "unknown-token" })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "invalid_link" });
      const [row] = await setup.database.select().from(userNotificationSettings);
      expect(row!.enabled).toBe(true);
    } finally { await closeTaskFixture(); }
  });
});
