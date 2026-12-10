import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { notificationDeliveries, telegramQuestionMessages, userNotificationChannels } from "../src/infra/database/schema";
import { start } from "../../../apps/web/e2e/fakeTelegram/fakeTelegramServer";
import { closeTaskFixture } from "./task-api-support";
import { NOW, QUESTIONS, setupTelegram } from "./support/telegramDispatchSetup";

describe("Telegram notification delivery and retries", () => {
  it("uses Telegram retry_after for a 429 response", async () => {
    const setup = await setupTelegram({ kind: "text", text: "A conta de IA atingiu o limite" });
    const fake = await start();
    try {
      fake.failNext("sendMessage", 429, { ok: false, parameters: { retry_after: 30 } });
      await setup.dispatcher(fake.url).tick();
      const [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "pending", attempts: 1, nextAttemptAt: new Date(NOW.getTime() + 30_000), lastError: "rate_limited" });
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("records a Telegram failure after three server errors", async () => {
    const setup = await setupTelegram({ kind: "text", text: "A conta de IA atingiu o limite" });
    const fake = await start();
    try {
      fake.failNext("sendMessage", 500);
      fake.failNext("sendMessage", 500);
      fake.failNext("sendMessage", 500);
      await setup.dispatcher(fake.url).tick();
      await setup.dispatcher(fake.url, () => new Date(NOW.getTime() + 60_000)).tick();
      await setup.dispatcher(fake.url, () => new Date(NOW.getTime() + 360_000)).tick();
      const [row] = await setup.database.select().from(notificationDeliveries);
      const [channel] = await setup.database.select().from(userNotificationChannels).where(eq(userNotificationChannels.channel, "telegram"));
      expect(row).toMatchObject({ state: "failed", attempts: 3, lastError: "unavailable" });
      expect(channel?.lastFailureAt).toEqual(new Date(NOW.getTime() + 360_000));
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("fails a blocked Telegram bot on the first attempt", async () => {
    const setup = await setupTelegram({ kind: "text", text: "A conta de IA atingiu o limite" });
    const fake = await start();
    try {
      fake.failNext("sendMessage", 403);
      await setup.dispatcher(fake.url).tick();
      const [row] = await setup.database.select().from(notificationDeliveries);
      const [channel] = await setup.database.select().from(userNotificationChannels).where(eq(userNotificationChannels.channel, "telegram"));
      expect(row).toMatchObject({ state: "failed", attempts: 1, lastError: "blocked" });
      expect(channel?.lastFailureAt).toEqual(NOW);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("retries only the question message that failed", async () => {
    const setup = await setupTelegram({ kind: "question", requestId: crypto.randomUUID(), questions: QUESTIONS });
    const fake = await start();
    try {
      fake.failAfter("sendMessage", 1, 500);
      await setup.dispatcher(fake.url).tick();
      expect(await setup.messages.findOpenByRequest(setup.request!.id)).toHaveLength(1);
      expect(fake.sentMessages()).toHaveLength(1);
      expect(fake.calls().filter((call) => call.path.endsWith("/sendMessage")).map((call) => call.body.parse_mode)).toEqual(["HTML", "HTML"]);
      await setup.dispatcher(fake.url, () => new Date(NOW.getTime() + 60_000)).tick();
      expect(await setup.database.select().from(telegramQuestionMessages)).toHaveLength(2);
      expect(fake.sentMessages()).toHaveLength(2);
      expect(fake.sentMessages().every((message) => message.parse_mode === "HTML")).toBe(true);
      expect(fake.calls().filter((call) => call.path.endsWith("/sendMessage"))).toHaveLength(3);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("sends every question without buttons when any question is secret", async () => {
    const questions = [QUESTIONS[0]!, { ...QUESTIONS[1]!, secret: true }];
    const setup = await setupTelegram({ kind: "question", requestId: crypto.randomUUID(), questions });
    const fake = await start();
    try {
      await setup.dispatcher(fake.url).tick();
      expect(fake.sentMessages()).toHaveLength(2);
      for (const message of fake.sentMessages()) {
        expect(message).not.toHaveProperty("reply_markup");
        expect(message.text).toContain("Pergunta sigilosa: responda no Flow Dev");
      }
      expect(await setup.database.select().from(telegramQuestionMessages)).toHaveLength(0);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it.each(["secret", "long"])("does not resend a %s message after a partial failure", async (kind) => {
    const first = kind === "long" ? { ...QUESTIONS[0]!, options: [{ label: "CSV", description: "x".repeat(5000) }] } : QUESTIONS[0]!;
    const second = kind === "secret" ? { ...QUESTIONS[1]!, secret: true } : QUESTIONS[1]!;
    const setup = await setupTelegram({ kind: "question", requestId: crypto.randomUUID(), questions: [first, second] });
    const fake = await start();
    try {
      fake.failAfter("sendMessage", 1, 500);
      await setup.dispatcher(fake.url).tick();
      expect(fake.sentMessages()).toHaveLength(1);
      expect(fake.sentMessages()[0]).not.toHaveProperty("reply_markup");
      await setup.dispatcher(fake.url, () => new Date(NOW.getTime() + 60_000)).tick();
      expect(fake.sentMessages()).toHaveLength(2);
      if (kind === "secret") {
        expect(fake.sentMessages()[1]!.text).toContain("Pergunta sigilosa: responda no Flow Dev");
        expect(fake.sentMessages()[1]!.text).not.toContain("Qual escopo?");
      } else expect(fake.sentMessages()[1]!.text).toContain("Qual escopo?");
      expect(fake.calls().filter((call) => call.path.endsWith("/sendMessage"))).toHaveLength(3);
      if (kind === "secret") expect(await setup.database.select().from(telegramQuestionMessages)).toHaveLength(0);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
});
