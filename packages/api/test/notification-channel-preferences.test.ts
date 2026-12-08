import { describe, expect, it } from "vitest";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { userNotificationChannels } from "../src/infra/database/schema";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const FIXED_TIME = new Date("2026-12-08T10:00:00.000Z");

describe("notification channel preferences", () => {
  it("defaults app on and Telegram off and updates a single Telegram group", async () => {
    const setup = await taskFixture();
    try {
      const preferences = createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database), clock: () => FIXED_TIME });
      await preferences.updateChannel(setup.ownerId, { channel: "email", enabled: false, groups: { failures: false } });
      const defaults = await preferences.readChannels(setup.ownerId);
      expect(defaults.app).toEqual({ enabled: true, groups: { waiting: true, completed: true, failures: true }, lastFailureAt: null });
      expect(defaults.telegram).toEqual({ enabled: false, groups: { waiting: true, completed: true, failures: true }, lastFailureAt: null });
      await preferences.updateChannel(setup.ownerId, { channel: "telegram", groups: { completed: false } });
      const updated = await preferences.readChannels(setup.ownerId);
      expect(updated.telegram).toEqual({ enabled: false, groups: { waiting: true, completed: false, failures: true }, lastFailureAt: null });
      expect(updated.email).toEqual({ enabled: false, groups: { waiting: true, completed: true, failures: false }, lastFailureAt: null });
      const rows = await setup.database.select().from(userNotificationChannels);
      expect(rows.map((row) => row.channel).sort()).toEqual(["email", "telegram"]);
    } finally { await closeTaskFixture(); }
  });
});
