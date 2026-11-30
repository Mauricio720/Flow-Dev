import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { notificationDeliveries, userNotificationSettings } from "../src/infra/database/schema";
import { InMemoryEmailSender } from "./support/inMemoryEmailSender";
import { linkToken, mailDispatcher, settingsService } from "./support/notificationMail";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const time0 = new Date(Date.now() + 10_000);
const HOUR_MS = 60 * 60 * 1000;

describe("confirmation dispatch", () => {
  it("sends only the latest confirmation when two addresses were saved before the worker ran", async () => {
    const setup = await taskFixture();
    try {
      const service = settingsService(setup, () => time0, ["nonce-a", "nonce-b"]);
      await service.saveEmail(setup.ownerId, "a@example.com");
      await service.saveEmail(setup.ownerId, "b@example.com");
      const sender = new InMemoryEmailSender();
      await mailDispatcher(setup, sender, () => time0).tick();
      expect(sender.sent).toHaveLength(1);
      expect(sender.sent[0]!.to).toBe("b@example.com");
      expect(await service.confirm(setup.ownerId, linkToken(sender.sent[0]!))).toMatchObject({ email: "b@example.com" });
      const states = await setup.database.select({ state: notificationDeliveries.state, reason: notificationDeliveries.discardReason }).from(notificationDeliveries);
      expect(states).toContainEqual({ state: "discarded", reason: "superseded" });
    } finally { await closeTaskFixture(); }
  });
  it("discards a confirmation whose pending link already expired", async () => {
    const setup = await taskFixture();
    try {
      await settingsService(setup, () => time0, ["nonce-c"]).saveEmail(setup.ownerId, "c@example.com");
      await setup.database.update(userNotificationSettings).set({ pendingExpiresAt: new Date(time0.getTime() - HOUR_MS) }).where(eq(userNotificationSettings.userId, setup.ownerId));
      const sender = new InMemoryEmailSender();
      await mailDispatcher(setup, sender, () => time0).tick();
      expect(sender.sent).toEqual([]);
      expect((await setup.database.select().from(notificationDeliveries))[0]).toMatchObject({ state: "discarded", discardReason: "expired" });
    } finally { await closeTaskFixture(); }
  });
});
