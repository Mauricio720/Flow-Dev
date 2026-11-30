import { describe, expect, it } from "vitest";
import { notificationDeliveries, userNotificationSettings } from "../src/infra/database/schema";
import { deliverMail, linkToken, settingsService } from "./support/notificationMail";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const time0 = new Date(Date.now() + 10_000);
const HOUR_MS = 60 * 60 * 1000;
const at = (hours: number) => () => new Date(time0.getTime() + hours * HOUR_MS);
const sentToken = async (setup: Awaited<ReturnType<typeof taskFixture>>, clock = at(0)) => linkToken((await deliverMail(setup, clock))[0]!);

describe("notification settings service", () => {
  it("saves a valid normalized address and queues confirmation immediately", async () => {
    const setup = await taskFixture();
    try {
      const result = await settingsService(setup, at(0), ["nonce-1"]).saveEmail(setup.ownerId, " Ana@Empresa.com ");
      const [delivery] = await setup.database.select().from(notificationDeliveries);
      expect(result).toMatchObject({ state: "pending", email: null, pendingEmail: "ana@empresa.com" });
      expect(delivery).toMatchObject({ kind: "address_confirmation", dueAt: time0, nextAttemptAt: time0, refs: { nonce: "nonce-1" } });
    } finally { await closeTaskFixture(); }
  });
  it("confirms after three hours once and rejects token reuse", async () => {
    const setup = await taskFixture();
    try {
      await settingsService(setup, at(0), ["nonce-2"]).saveEmail(setup.ownerId, "ana@empresa.com");
      const token = await sentToken(setup);
      const later = settingsService(setup, at(3));
      expect(await later.confirm(setup.ownerId, token)).toMatchObject({ state: "confirmed", email: "ana@empresa.com", pendingEmail: null });
      await expect(later.confirm(setup.ownerId, token)).rejects.toMatchObject({ reason: "invalid_link" });
    } finally { await closeTaskFixture(); }
  });
  it("rejects an expired token", async () => {
    const setup = await taskFixture();
    try {
      await settingsService(setup, at(0), ["nonce-3"]).saveEmail(setup.ownerId, "ana@empresa.com");
      const token = await sentToken(setup);
      await expect(settingsService(setup, at(25)).confirm(setup.ownerId, token)).rejects.toMatchObject({ reason: "invalid_link" });
    } finally { await closeTaskFixture(); }
  });
  it("rejects a confirmation token used by another account", async () => {
    const setup = await taskFixture();
    try {
      await settingsService(setup, at(0), ["nonce-4"]).saveEmail(setup.ownerId, "ana@empresa.com");
      const token = await sentToken(setup);
      await expect(settingsService(setup, at(0)).confirm(setup.readerId, token)).rejects.toMatchObject({ reason: "invalid_link" });
      expect((await setup.database.select().from(userNotificationSettings)).map((row) => row.email)).toEqual([null]);
    } finally { await closeTaskFixture(); }
  });
  it("invalidates an older link after a newer address is saved", async () => {
    const setup = await taskFixture();
    try {
      const create = settingsService(setup, at(0), ["nonce-5", "nonce-6"]);
      await create.saveEmail(setup.ownerId, "a@example.com");
      const oldToken = await sentToken(setup);
      await create.saveEmail(setup.ownerId, "b@example.com");
      await expect(create.confirm(setup.ownerId, oldToken)).rejects.toMatchObject({ reason: "invalid_link" });
      expect(await create.confirm(setup.ownerId, await sentToken(setup))).toMatchObject({ email: "b@example.com", pendingEmail: null });
    } finally { await closeTaskFixture(); }
  });
  it("limits confirmation sends to five per hour and accepts after the hour", async () => {
    const setup = await taskFixture();
    try {
      const create = settingsService(setup, at(0), ["1", "2", "3", "4", "5", "6"]);
      for (let index = 0; index < 5; index += 1) await create.saveEmail(setup.ownerId, "a@example.com");
      await expect(create.resendConfirmation(setup.ownerId)).rejects.toMatchObject({ reason: "too_many_requests" });
      expect(await settingsService(setup, () => new Date(time0.getTime() + 61 * 60 * 1000), ["later"]).resendConfirmation(setup.ownerId)).toMatchObject({ state: "pending" });
    } finally { await closeTaskFixture(); }
  });
  it("keeps the previous confirmed address until a replacement is confirmed", async () => {
    const setup = await taskFixture();
    try {
      await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, email: "ana@empresa.com", emailConfirmedAt: time0, unsubscribeTokenHash: "unsubscribe-hash" });
      expect(await settingsService(setup, at(0), ["replacement"]).saveEmail(setup.ownerId, "ana@pessoal.com")).toMatchObject({ email: "ana@empresa.com", pendingEmail: "ana@pessoal.com" });
    } finally { await closeTaskFixture(); }
  });
  it("rejects invalid addresses", async () => {
    const setup = await taskFixture();
    try { await expect(settingsService(setup, at(0)).saveEmail(setup.ownerId, "not-email")).rejects.toMatchObject({ reason: "invalid_email" }); }
    finally { await closeTaskFixture(); }
  });
});
