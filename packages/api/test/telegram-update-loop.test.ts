import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createTelegramUpdateLoop } from "../src/application/services/notifications/telegramUpdateLoop";
import { notificationDeliveries, users } from "../src/infra/database/schema";
import { DrizzleTelegramPollStateDao } from "../src/infra/database/dao/notifications/drizzleTelegramPollStateDao";
import { start } from "../../../apps/web/e2e/fakeTelegram/fakeTelegramServer";
import { closeTaskFixture } from "./task-api-support";
import { telegramUpdateSetup } from "./support/telegramUpdateSetup";

const logs: Array<{ event: string; fields?: Record<string, string | null> }> = [];
const log = (event: string, fields?: Record<string, string | null>) => logs.push({ event, fields });
const message = (updateId: number, chatId: number, text: string, type = "private") => ({ update_id: updateId, message: { message_id: updateId, chat: { id: chatId, type }, from: { id: chatId, username: "ana", first_name: "Ana" }, text } });

describe("Telegram update loop", () => {
  it("ignores group starts and links a private chat without logging its id", async () => {
    logs.length = 0;
    const fake = await start();
    const setup = await telegramUpdateSetup(fake, log);
    try {
      await setup.database.update(users).set({ displayName: "Ana" }).where(eq(users.id, setup.ownerId));
      const link = await setup.service.createLink(setup.ownerId);
      const code = link.url.split("start=")[1]!;
      fake.enqueueUpdate(message(1, 42, `/start ${code}`, "group"));
      fake.enqueueUpdate(message(2, 42, "oi"));
      fake.enqueueUpdate(message(3, 42, `/start ${code}`));
      await setup.loop.runOnce();
      expect(await setup.links.findByUser(setup.ownerId)).toMatchObject({ chatId: 42, displayName: "@ana" });
      expect(fake.sentMessages()).toEqual([{ chat_id: 42, text: "Conecte o Telegram na página Notificações do Flow Dev." }, { chat_id: 42, text: "Pronto! Este Telegram está conectado à conta de Ana no Flow Dev" }]);
      expect(logs).toEqual([{ event: "telegram_update_ignored", fields: { reason: "group_chat" } }, { event: "telegram_linked", fields: undefined }]);
      expect(JSON.stringify(logs)).not.toContain("42");
      expect(await setup.pollState.readOffset()).toBe(4);
      fake.enqueueUpdate(message(4, 42, `/start ${code}`));
      await setup.loop.runOnce();
      expect(fake.sentMessages()[2]).toEqual({ chat_id: 42, text: "Este link expirou. Gere outro na página Notificações do Flow Dev" });
      const bruno = await setup.service.createLink(setup.readerId);
      fake.enqueueUpdate(message(5, 42, `/start ${bruno.url.split("start=")[1]!}`));
      await setup.loop.runOnce();
      expect(fake.sentMessages()[3]).toEqual({ chat_id: 42, text: "Este Telegram já está conectado a outra conta do Flow Dev. Mande /parar para desconectá-lo antes" });
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("unlinks from /parar and discards pending Telegram deliveries", async () => {
    logs.length = 0;
    const fake = await start();
    const setup = await telegramUpdateSetup(fake, log);
    try {
      const link = await setup.service.createLink(setup.ownerId);
      fake.enqueueUpdate(message(1, 42, `/start ${link.url.split("start=")[1]!}`));
      await setup.loop.runOnce();
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, channel: "telegram", kind: "EV-11", occurrenceKey: "unlink-pending", refs: {}, content: {}, dueAt: new Date(), nextAttemptAt: new Date() });
      fake.enqueueUpdate(message(2, 42, "/parar"));
      await setup.loop.runOnce();
      expect(await setup.links.findByUser(setup.ownerId)).toBeNull();
      const [pending] = await setup.database.select().from(notificationDeliveries).where(eq(notificationDeliveries.occurrenceKey, "unlink-pending"));
      expect(pending).toMatchObject({ state: "discarded", discardReason: "unlinked" });
      expect(logs.some((entry) => entry.event === "telegram_unlinked")).toBe(true);
      const replacement = await setup.service.createLink(setup.ownerId);
      await setup.service.consumeStart({ chatId: 77, fromId: 77, displayName: "@ana", code: replacement.url.split("start=")[1]! });
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, channel: "telegram", kind: "EV-11", occurrenceKey: "unlink-page-pending", refs: {}, content: {}, dueAt: new Date(), nextAttemptAt: new Date() });
      await setup.service.unlink(setup.ownerId);
      expect(await setup.links.findByUser(setup.ownerId)).toBeNull();
      const [pagePending] = await setup.database.select().from(notificationDeliveries).where(eq(notificationDeliveries.occurrenceKey, "unlink-page-pending"));
      expect(pagePending).toMatchObject({ state: "discarded", discardReason: "unlinked" });
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("saves each successful offset and resumes at the failed update", async () => {
    logs.length = 0;
    const fake = await start();
    const setup = await telegramUpdateSetup(fake, log);
    try {
      [1, 2, 3].forEach((id) => fake.enqueueUpdate({ update_id: id }));
      const seen: number[] = [];
      let fail = true;
      const handler = { handle: async (update: unknown) => { const id = (update as { update_id: number }).update_id; seen.push(id); if (id === 2 && fail) { fail = false; throw new Error("handler_failed"); } } };
      const loop = createTelegramUpdateLoop({ client: setup.client, state: setup.pollState, handler, log });
      await expect(loop.runOnce()).rejects.toThrow("handler_failed");
      expect(await setup.pollState.readOffset()).toBe(2);
      await loop.runOnce();
      expect(seen).toEqual([1, 2, 2, 3]);
      expect(await setup.pollState.readOffset()).toBe(4);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("waits 30 seconds after Telegram polling conflict", async () => {
    logs.length = 0;
    const fake = await start();
    const setup = await telegramUpdateSetup(fake, log);
    try {
      let at = new Date("2026-12-08T12:00:00Z");
      const loop = createTelegramUpdateLoop({ client: setup.client, state: new DrizzleTelegramPollStateDao(setup.database), handler: { handle: async () => {} }, clock: () => at, log });
      fake.failNext("getUpdates", 409);
      await loop.runOnce();
      await loop.runOnce();
      expect(fake.calls().filter((call) => call.path.endsWith("/getUpdates"))).toHaveLength(1);
      at = new Date(at.getTime() + 30_000);
      await loop.runOnce();
      expect(fake.calls().filter((call) => call.path.endsWith("/getUpdates"))).toHaveLength(2);
      expect(logs.some((entry) => entry.event === "telegram_polling_conflict")).toBe(true);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
});
