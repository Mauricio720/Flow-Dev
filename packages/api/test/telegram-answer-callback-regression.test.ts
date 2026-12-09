import { DrizzleTelegramPollStateDao } from "../src/infra/database/dao/notifications/drizzleTelegramPollStateDao";
import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { answerFixture, cleanupTerminalFolders } from "./telegram-answer-callback-support";

afterEach(async () => { await cleanupTerminalFolders(); });

const choice = (question: string, multiSelect = false, secret = false) => ({ question, header: question, multiSelect, secret, options: [{ label: "CSV", description: "" }, { label: "XLSX", description: "" }] });

describe("Telegram answer callbacks", () => {
  it("V-08a/V-08m sends a complete answer through the real session controller in one poll", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    await flow.runChoice(flow.rows[0]!, 0, 1);
    const saved = await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id);
    expect(saved).toMatchObject({ status: "answered", answeredBy: flow.world.setup.ownerId, answer: { answers: { "Formato?": "CSV" } } });
    expect(flow.fake.calls().some((call) => call.path.endsWith("/answerCallbackQuery"))).toBe(true);
    expect(flow.log.some((item) => item.event === "telegram_answer_submitted")).toBe(true);
    expect(JSON.stringify(flow.log)).not.toMatch(/CSV|Formato\?|50801/);
    await flow.fake.stop();
  });

  it("advances past a permanently rejected callback and processes the next start", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    try {
      flow.fake.failNext("answerCallbackQuery", 400);
      const next = { update_id: 2, message: { message_id: 2, chat: { id: flow.chatId, type: "private" }, from: { id: flow.chatId }, text: "/start valid" } };
      flow.fake.enqueueUpdate({ update_id: 1, callback_query: { id: "tap-1", from: { id: flow.chatId }, data: `a:${flow.rows[0]!.id}:0`, message: { chat: { id: flow.chatId, type: "private" } } } });
      flow.fake.enqueueUpdate(next);
      await flow.loop.runOnce();
      const saved = await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id);
      expect(saved).toMatchObject({ status: "answered", answer: { answers: { "Formato?": "CSV" } } });
      expect(flow.log.filter((item) => item.event === "telegram_answer_submitted")).toHaveLength(1);
      expect(flow.log).toContainEqual({ event: "telegram_reply_failed", fields: { code: "rejected" } });
      expect(flow.fake.sentMessages()).toHaveLength(1);
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(3);
      await flow.loop.runOnce();
      expect(flow.fake.sentMessages()).toHaveLength(1);
      expect(flow.log.filter((item) => item.event === "telegram_answer_submitted")).toHaveLength(1);
    } finally { await flow.fake.stop(); }
  });

  it("retries a callback after a temporary response failure without resubmitting the answer", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    try {
      flow.fake.failNext("answerCallbackQuery", 500);
      await expect(flow.runChoice(flow.rows[0]!, 0, 1)).rejects.toMatchObject({ code: "unavailable" });
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(0);
      await flow.loop.runOnce();
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(2);
      expect(flow.log.filter((item) => item.event === "telegram_answer_submitted")).toHaveLength(1);
      expect(flow.fake.calls().some((call) => call.body.text === "Esta pergunta já foi respondida")).toBe(true);
    } finally { await flow.fake.stop(); }
  });

  it("V-08b retains a change until every question has an answer", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?"), choice("Destino?")] });
    await flow.runChoice(flow.rows[0]!, 0, 1);
    await flow.runChoice(flow.rows[0]!, 1, 2);
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.runChoice(flow.rows[1]!, 0, 3);
    expect(await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id)).toMatchObject({ status: "answered", answer: { answers: { "Formato?": "XLSX", "Destino?": "CSV" } } });
    await flow.fake.stop();
  });
  it("requires confirmation before a multiple choice answer counts", async () => {
    const flow = await answerFixture({ questions: [choice("Verificações?", true)] });
    await flow.runChoice(flow.rows[0]!, 0, 1);
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.runConfirm(flow.rows[0]!, 2);
    expect(flow.fake.calls().at(-1)?.body.text).toBe("Respostas enviadas");
    expect(await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id), JSON.stringify(flow.fake.calls())).toMatchObject({ status: "answered", answer: { answers: { "Verificações?": ["CSV"] } } });
    await flow.fake.stop();
  });
  it("V-08l refuses a secret question before calling the controller", async () => {
    const flow = await answerFixture({ questions: [choice("Segredo?", false, true)] });
    await flow.runChoice(flow.rows[0]!, 0, 1);
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    expect(flow.log).toContainEqual({ event: "telegram_answer_refused", fields: { code: "telegram_secret_answer" } });
    await flow.fake.stop();
  });

});
