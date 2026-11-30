import { describe, expect, it } from "vitest";
import { unsubscribeToken } from "../src/application/services/notifications/notificationTokens";
import { NotificationSettingsController } from "../src/controllers/notificationSettingsController";
import { userNotificationSettings } from "../src/infra/database/schema";
import { createNotificationsRouter } from "../src/routers/notifications";
import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { settingsService } from "./support/notificationMail";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const time0 = new Date(Date.now() + 10_000);

async function seeded(setup: Awaited<ReturnType<typeof taskFixture>>) {
  const service = settingsService(setup, () => time0, ["unsubscribe-nonce"]);
  await service.saveEmail(setup.ownerId, "ana@example.com");
  await setup.database.update(userNotificationSettings).set({ email: "ana@example.com", emailConfirmedAt: time0, pendingEmail: null, pendingTokenHash: null, pendingExpiresAt: null, waitingEnabled: false, failuresEnabled: false });
  return createNotificationsRouter(new NotificationSettingsController(service)).createCaller({ principal: null, requestId: "unsubscribe-test" });
}

describe("notifications.unsubscribe", () => {
  it("disables notifications without login using the raw link token and preserves group choices", async () => {
    const setup = await taskFixture();
    try {
      const caller = await seeded(setup);
      expect(await caller.unsubscribe({ token: unsubscribeToken({ secret: TEST_TOKEN_SECRET, userId: setup.ownerId }) })).toEqual({ done: true });
      const [row] = await setup.database.select().from(userNotificationSettings);
      expect(row).toMatchObject({ enabled: false, waitingEnabled: false, completedEnabled: true, failuresEnabled: false });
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
