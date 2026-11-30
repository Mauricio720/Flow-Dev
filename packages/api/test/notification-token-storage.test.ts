import { describe, expect, it } from "vitest";
import { notificationDeliveries, userNotificationSettings } from "../src/infra/database/schema";
import { hashNotificationToken } from "../src/application/services/notifications/notificationTokens";
import { deliverMail, linkToken, settingsService } from "./support/notificationMail";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const time0 = new Date(Date.now() + 10_000);

describe("notification token storage", () => {
  it("keeps only hashes, refuses the stored hash as a token and enables every group on first confirmation", async () => {
    const setup = await taskFixture();
    try {
      const service = settingsService(setup, () => time0, ["secret-nonce"]);
      await service.saveEmail(setup.ownerId, "ana@empresa.com");
      const token = linkToken((await deliverMail(setup, () => time0))[0]!);
      const [settings] = await setup.database.select().from(userNotificationSettings);
      const stored = JSON.stringify([settings, await setup.database.select().from(notificationDeliveries)]);
      expect(settings!.pendingTokenHash).toBe(hashNotificationToken(token));
      expect(stored).not.toContain(token);
      await expect(service.confirm(setup.ownerId, settings!.pendingTokenHash!)).rejects.toMatchObject({ reason: "invalid_link" });
      expect(await service.confirm(setup.ownerId, token)).toMatchObject({ enabled: true, groups: { waiting: true, completed: true, failures: true } });
    } finally { await closeTaskFixture(); }
  });
});
