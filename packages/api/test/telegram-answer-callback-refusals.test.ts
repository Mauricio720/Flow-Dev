import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { taskTerminalRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import { answerFixture, cleanupTerminalFolders } from "./telegram-answer-callback-support";

afterEach(async () => { await cleanupTerminalFolders(); });

const choice = (question: string, multiSelect = false, secret = false) => ({ question, header: question, multiSelect, secret, options: [{ label: "CSV", description: "" }, { label: "XLSX", description: "" }] });

describe("Telegram answer callback refusals", () => {
  it("V-08e keeps the screen answer when Telegram arrives second", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    await flow.world.harness.caller.session.answerQuestion({ projectId: flow.world.scope.projectId, taskId: flow.world.scope.taskId, requestId: flow.request.id, answers: { "Formato?": { labels: ["XLSX"] } } });
    await flow.runChoice(flow.rows[0]!, 0, 1);
    expect(await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id)).toMatchObject({ status: "answered", answer: { answers: { "Formato?": "XLSX" } } });
    expect(flow.fake.calls().some((call) => call.body.text === "Esta pergunta já foi respondida")).toBe(true);
    await flow.fake.stop();
  });

  it("V-08i ignores a redelivered callback after committing the first answer", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    await flow.runChoice(flow.rows[0]!, 0, 1);
    await flow.runChoice(flow.rows[0]!, 1, 1);
    const saved = await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id);
    expect(saved).toMatchObject({ status: "answered", answer: { answers: { "Formato?": "CSV" } } });
    expect(flow.log.filter((item) => item.event === "telegram_answer_submitted")).toHaveLength(1);
    await flow.fake.stop();
  });

  it("V-08h rejects callbacks from a disconnected or different Telegram account", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    await flow.links.unlink(flow.world.setup.ownerId);
    await flow.runChoice(flow.rows[0]!, 0, 1);
    expect(flow.fake.calls().some((call) => call.body.text === "Este chat não está conectado ao Flow Dev")).toBe(true);
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.links.link({ userId: flow.world.setup.ownerId, chatId: flow.chatId, displayName: "Ana", linkedAt: new Date() });
    await flow.runChoice(flow.rows[0]!, 0, 2, flow.chatId + 1);
    expect(flow.fake.calls().filter((call) => call.body.text === "Este chat não está conectado ao Flow Dev")).toHaveLength(2);
    await flow.fake.stop();
  });

  it("V-08f maps cancelled requests and inactive sessions to their Telegram refusals", async () => {
    const closed = await answerFixture({ questions: [choice("Formato?")] });
    await closed.world.setup.database.update(taskTerminalRequests).set({ status: "cancelled" }).where(eq(taskTerminalRequests.id, closed.request.id));
    await closed.runChoice(closed.rows[0]!, 0, 1);
    expect(closed.fake.calls().some((call) => call.body.text === "Esta pergunta foi encerrada")).toBe(true);
    await closed.fake.stop();
    const ended = await answerFixture({ questions: [choice("Formato?")] });
    await ended.world.setup.database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.id, ended.world.sessionId));
    await ended.runChoice(ended.rows[0]!, 0, 1);
    expect(ended.fake.calls().some((call) => call.body.text === "A sessão não está mais ativa")).toBe(true);
    await ended.fake.stop();
  });

  it("V-08g refuses after the work claim is released", async () => {
    const flow = await answerFixture({ questions: [choice("Formato?")] });
    flow.world.setup.world.assignees = ["77"];
    await flow.runChoice(flow.rows[0]!, 0, 1);
    expect(flow.fake.calls().some((call) => call.body.text === "Você não é mais a operadora deste trabalho"), JSON.stringify({ calls: flow.fake.calls(), log: flow.log })).toBe(true);
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.fake.stop();
  });
});
