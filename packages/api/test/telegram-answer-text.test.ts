import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { answerFixture, cleanupTerminalFolders, insertPendingRequest } from "./telegram-answer-callback-support";

afterEach(async () => { await cleanupTerminalFolders(); });

const question = { question: "Formato?", header: "Formato", multiSelect: false, allowOther: true, options: [{ label: "CSV", description: "" }] };

describe("Telegram answer text", () => {
  it("V-08c sends a force reply prompt and submits its reply as free text", async () => {
    const flow = await answerFixture({ questions: [question] });
    await flow.runOther(flow.rows[0]!, 1);
    const prompt = flow.fake.sentMessages()[0];
    expect(prompt).toMatchObject({ text: "Escreva sua resposta", reply_markup: { force_reply: true } });
    await flow.runText("Parquet", 1, 2);
    expect(await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id)).toMatchObject({ status: "answered", answer: { answers: { "Formato?": "Parquet" } } });
    await flow.fake.stop();
  });

  it("V-08d instructs linked chats when text is not a reply", async () => {
    const flow = await answerFixture({ questions: [question] });
    await flow.runText("CSV", undefined, 1);
    expect(flow.fake.sentMessages()).toContainEqual(expect.objectContaining({ text: "Para responder, toque num botão ou responda à mensagem da pergunta." }));
    expect(flow.fake.sentMessages().find((message) => message.text === "Para responder, toque num botão ou responda à mensagem da pergunta.")).not.toHaveProperty("parse_mode");
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.fake.stop();
  });

  it("V-08j explains over-limit replies and leaves the question open", async () => {
    const flow = await answerFixture({ questions: [question] });
    await flow.runText("x".repeat(2_001), 77, 1);
    expect(flow.fake.sentMessages()).toContainEqual(expect.objectContaining({ text: "A resposta excede o limite de caracteres permitido" }));
    expect(flow.fake.sentMessages().find((message) => message.text === "A resposta excede o limite de caracteres permitido")).not.toHaveProperty("parse_mode");
    expect(await flow.messages.findById(flow.rows[0]!.id)).toMatchObject({ state: "open", draft: { labels: [] } });
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.fake.stop();
  });

  it("V-08k keeps a reply tied to its request while a later request uses its own button", async () => {
    const flow = await answerFixture({ questions: [question] });
    const later = await insertPendingRequest(flow.world, { questions: [{ ...question, question: "Destino?" }] });
    const laterRow = { id: crypto.randomUUID(), question: "Destino?" };
    await flow.messages.insert({ id: laterRow.id, requestId: later.id, questionKey: laterRow.question, userId: flow.world.setup.ownerId, chatId: flow.chatId, messageId: 78, draft: { labels: [] } });
    await flow.runText("Parquet", 77, 1);
    await flow.runChoice(laterRow, 0, 2);
    expect(await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id)).toMatchObject({ status: "answered", answer: { answers: { "Formato?": "Parquet" } } });
    expect(await new DrizzleSessionRequestDao(flow.world.setup.database).findById(later.id)).toMatchObject({ status: "answered", answer: { answers: { "Destino?": "CSV" } } });
    await flow.fake.stop();
  });

  it("V-08j explains an invalid option combination and leaves the question open", async () => {
    const flow = await answerFixture({ questions: [question] });
    await flow.messages.updateDraft(flow.rows[0]!.id, { labels: ["Inválida"] });
    await flow.runConfirm(flow.rows[0]!, 1);
    expect(flow.fake.calls().some((call) => call.body.text === "A resposta não é válida para esta pergunta")).toBe(true);
    expect(await flow.messages.findById(flow.rows[0]!.id)).toMatchObject({ state: "open", draft: { labels: ["Inválida"] } });
    expect((await new DrizzleSessionRequestDao(flow.world.setup.database).findById(flow.request.id))?.status).toBe("pending");
    await flow.fake.stop();
  });
});
