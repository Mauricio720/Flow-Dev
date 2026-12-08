import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleTelegramPollStateDao } from "../src/infra/database/dao/notifications/drizzleTelegramPollStateDao";
import { answerFixture, cleanupTerminalFolders } from "./telegram-answer-callback-support";

afterEach(async () => { await cleanupTerminalFolders(); });
const choice = (question: string, multiSelect = false) => ({ question, header: question, multiSelect, options: [{ label: "CSV", description: "" }, { label: "XLSX", description: "" }] });

describe("Telegram multiple choice callbacks", () => {
  it("marks and unmarks a choice while preserving the message text", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?", true)] });
    try {
      await flow.runChoice(flow.rows[0]!, 0, 1);
      await flow.runChoice(flow.rows[0]!, 0, 2);
      const edits = flow.fake.editedMessages();
      expect(edits).toHaveLength(2);
      expect(edits[0]).toMatchObject({ text: "Texto original da pergunta", reply_markup: { inline_keyboard: [[{ text: "✓ CSV" }], [{ text: "XLSX" }], [{ text: "Confirmar" }]] } });
      expect(edits[1]).toMatchObject({ text: "Texto original da pergunta", reply_markup: { inline_keyboard: [[{ text: "CSV" }], [{ text: "XLSX" }], [{ text: "Confirmar" }]] } });
    } finally { await flow.fake.stop(); }
  });
  it("logs a permanent edit failure and advances the offset", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?", true)] });
    try {
      flow.fake.failNext("editMessageText", 400);
      await flow.runChoice(flow.rows[0]!, 0, 1);
      expect(flow.log).toContainEqual({ event: "telegram_reply_failed", fields: { code: "rejected" } });
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(2);
      expect((await flow.messages.findById(flow.rows[0]!.id))?.draft.labels).toEqual(["CSV"]);
    } finally { await flow.fake.stop(); }
  });
  it("retries a temporary edit failure without toggling the choice twice", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?", true)] });
    try {
      flow.fake.failNext("editMessageText", 500);
      await expect(flow.runChoice(flow.rows[0]!, 0, 1)).rejects.toMatchObject({ code: "unavailable" });
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(0);
      await flow.loop.runOnce();
      expect((await flow.messages.findById(flow.rows[0]!.id))?.draft.labels).toEqual(["CSV"]);
      expect(flow.fake.editedMessages().at(-1)).toMatchObject({ reply_markup: { inline_keyboard: [[{ text: "✓ CSV" }], [{ text: "XLSX" }], [{ text: "Confirmar" }]] } });
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(2);
    } finally { await flow.fake.stop(); }
  });
  it("keeps a selection when the callback acknowledgement is retried", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?", true)] });
    try {
      flow.fake.failNext("answerCallbackQuery", 500);
      await expect(flow.runChoice(flow.rows[0]!, 0, 1)).rejects.toMatchObject({ code: "unavailable" });
      await flow.loop.runOnce();
      expect((await flow.messages.findById(flow.rows[0]!.id))?.draft.labels).toEqual(["CSV"]);
      expect(await new DrizzleTelegramPollStateDao(flow.world.setup.database).readOffset()).toBe(2);
    } finally { await flow.fake.stop(); }
  });
  it("asks for a selection when confirmation has no choices", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?", true)] });
    try {
      await flow.runConfirm(flow.rows[0]!, 1);
      expect(flow.fake.calls().at(-1)?.body.text).toBe("Escolha ao menos uma opção antes de confirmar.");
      expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
      expect(flow.log.some((item) => item.event === "telegram_answer_submitted")).toBe(false);
    } finally { await flow.fake.stop(); }
  });
  it("stores a confirmation while other questions are unanswered", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?", true), choice("Destino?")] });
    try {
      await flow.runChoice(flow.rows[0]!, 0, 1);
      await flow.runConfirm(flow.rows[0]!, 2);
      expect(flow.fake.calls().at(-1)?.body.text).toBe("Resposta guardada. Falta responder às demais perguntas.");
      expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
      expect((await flow.messages.findById(flow.rows[0]!.id))?.draft).toMatchObject({ labels: ["CSV"], confirmed: true });
      await flow.runChoice(flow.rows[1]!, 0, 3);
      expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("answered");
    } finally { await flow.fake.stop(); }
  });
});
