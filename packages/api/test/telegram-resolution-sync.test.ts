import { afterEach, describe, expect, it } from "vitest";
import { TelegramResolutionSync } from "../src/application/services/notifications/telegramResolutionSync";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleTelegramQuestionMessagesDao } from "../src/infra/database/dao/notifications/drizzleTelegramQuestionMessagesDao";
import { TelegramBotClient } from "../src/infra/notifications/telegramBotClient";
import { taskTerminalRequests } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import { answerFixture, cleanupTerminalFolders, insertPendingRequest } from "./telegram-answer-callback-support";

afterEach(async () => { await cleanupTerminalFolders(); });

describe("Telegram resolution sync", () => {
  it("V-09a–d edits Telegram answers, screen answers, and cancellations once", async () => {
    const flow = await answerFixture({ questions: [{ question: "Formato?", header: "Formato", multiSelect: false, options: [{ label: "CSV", description: "" }] }] });
    const screen = await insertPendingRequest(flow.world, { questions: [{ question: "Tela?", header: "Tela", multiSelect: false, options: [{ label: "XLSX", description: "" }] }] });
    const closed = await insertPendingRequest(flow.world, { questions: [{ question: "Cancelada?", header: "Cancelada", multiSelect: false, options: [{ label: "CSV", description: "" }] }] });
    const messages = new DrizzleTelegramQuestionMessagesDao(flow.world.setup.database);
    await messages.updateDraft(flow.rows[0]!.id, { labels: ["<CSV>"], confirmed: true });
    await messages.insert({ id: crypto.randomUUID(), requestId: screen.id, questionKey: "Tela?", userId: flow.world.setup.ownerId, chatId: flow.chatId, messageId: 80, draft: { labels: [] } });
    await messages.insert({ id: crypto.randomUUID(), requestId: closed.id, questionKey: "Cancelada?", userId: flow.world.setup.ownerId, chatId: flow.chatId, messageId: 81, draft: { labels: [] } });
    const requests = new DrizzleSessionRequestDao(flow.world.setup.database);
    await requests.answerIfPending({ requestId: flow.request.id, answer: { answers: { "Formato?": "<CSV>" } }, answeredBy: flow.world.setup.ownerId, at: new Date() });
    await requests.answerIfPending({ requestId: screen.id, answer: { answers: { "Tela?": "XLSX" } }, answeredBy: flow.world.setup.ownerId, at: new Date() });
    await flow.world.setup.database.update(taskTerminalRequests).set({ status: "cancelled" }).where(eq(taskTerminalRequests.id, closed.id));
    const client = new TelegramBotClient({ token: "test", username: "flow_bot", apiUrl: flow.fake.url });
    flow.fake.failParseMode("editMessageText");
    const logs: unknown[] = [];
    const sync = new TelegramResolutionSync(messages, client, (event, fields) => logs.push({ event, fields }));
    await sync.runOnce();
    await sync.runOnce();
    expect(logs).toEqual([{ event: "telegram_format_fallback", fields: { code: "resolution" } }]);
    expect(flow.fake.editedMessages().map((body) => body.text).sort()).toEqual(["Encerrada", "✅ Respondida no Flow Dev", "✅ Respondida: &lt;CSV&gt;", "✅ Respondida: <CSV>"]);
    expect(flow.fake.calls().find((call) => call.path.endsWith("/editMessageText") && call.body.parse_mode === "HTML")!.body.text).toBe("✅ Respondida: &lt;CSV&gt;");
    expect(flow.fake.editedMessages().filter((body) => body.parse_mode === "HTML")).toHaveLength(3);
    expect(flow.fake.editedMessages().filter((body) => body.parse_mode === undefined)).toHaveLength(1);
    expect(flow.fake.editedMessages().every((body) => JSON.stringify(body.reply_markup) === JSON.stringify({ inline_keyboard: [] }))).toBe(true);
    expect(await messages.findById(flow.rows[0]!.id)).toMatchObject({ state: "answered" });
    expect((await messages.listOpenWithResolvedRequest(10))).toHaveLength(0);
    await flow.fake.stop();
  });
});
