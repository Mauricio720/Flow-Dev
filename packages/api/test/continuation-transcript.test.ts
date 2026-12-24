import { afterEach, describe, expect, it } from "vitest";
import { ContinuationTranscriptSource } from "../src/application/services/terminal/continuationTranscriptSource";
import { DrizzleContinuationTranscriptDao } from "../src/infra/database/dao/terminal/drizzleContinuationTranscriptDao";
import { DrizzleSessionChainDao } from "../src/infra/database/dao/terminal/drizzleSessionChainDao";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { taskTerminalMessages } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { executionWorld, seedAttachment, seedSession } from "./terminal-execution-support";

afterEach(closeTaskFixture);

const ORIGINAL_PROMPT = "Prompt original da sessão";

async function sourceFor(world: Awaited<ReturnType<typeof executionWorld>>) {
  const context = { readPrompt: async () => ORIGINAL_PROMPT };
  const chain = new DrizzleSessionChainDao(world.setup.database);
  const source = new ContinuationTranscriptSource({ transcripts: new DrizzleContinuationTranscriptDao(world.setup.database), chain, context });
  const session = await seedSession(world, { status: "running" });
  return { source, session, database: world.setup.database };
}

describe("ContinuationTranscriptSource", () => {
  it("V-06e orders the messages of the session by when they happened, not by insertion", async () => {
    const world = await executionWorld();
    const { source, session, database } = await sourceFor(world);
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 17, 10, minute));
    await database.insert(taskTerminalMessages).values([{ sessionId: session.id, role: "assistant", content: "terceira", occurredAt: at(3) }, { sessionId: session.id, role: "user", content: "primeira", occurredAt: at(1) }, { sessionId: session.id, role: "system", content: "nota do sistema", occurredAt: at(2) }, { sessionId: session.id, role: "assistant", content: "segunda", occurredAt: at(2) }]);
    const loaded = await source.load(session.id);
    expect(loaded.originalPrompt).toBe(ORIGINAL_PROMPT);
    expect(loaded.transcript).toEqual([{ speaker: "person", text: "primeira" }, { speaker: "agent", text: "segunda" }, { speaker: "agent", text: "terceira" }]);
  });

  it("V-06f names the attachments of the session without any file content", async () => {
    const world = await executionWorld();
    const { source, session } = await sourceFor(world);
    await seedAttachment(world.setup, { sessionId: session.id, name: "erro-tela.png", contentType: "image/png", byteSize: 2048 });
    const loaded = await source.load(session.id);
    expect(loaded.attachmentNames).toEqual(["erro-tela.png"]);
    expect(JSON.stringify(loaded)).not.toContain("image/png");
  });

  it("V-06g puts answered and pending questions in the conversation", async () => {
    const world = await executionWorld();
    const { source, session, database } = await sourceFor(world);
    const requests = new DrizzleSessionRequestDao(database);
    const questions = { questions: [{ id: "q1", question: "Como ligar a troca?", header: "Troca", options: [], multiSelect: false }] };
    const answered = await requests.insertRequest({ sessionId: session.id, kind: "question", toolUseId: "tool-1", payload: questions });
    await requests.answerIfPending({ requestId: answered.id, answer: { answers: { q1: "Opt-in por trabalho" } }, answeredBy: world.setup.ownerId, at: new Date() });
    await requests.insertRequest({ sessionId: session.id, kind: "question", toolUseId: "tool-2", payload: { questions: [{ id: "q2", question: "Qual provedor?", header: "P", options: [], multiSelect: false }] } });
    const loaded = await source.load(session.id);
    expect(loaded.transcript).toEqual([{ speaker: "question", text: "Como ligar a troca?" }, { speaker: "answer", text: "Opt-in por trabalho" }, { speaker: "question", text: "Qual provedor?" }, { speaker: "answer", text: "ainda sem resposta" }]);
  });

  it("V-06h joins the chain from the oldest session and takes the original prompt of the root", async () => {
    const world = await executionWorld();
    const { source, session, database } = await sourceFor(world);
    const successor = await seedSession(world, { status: "running", continuesSessionId: session.id });
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 17, 10, minute));
    await database.insert(taskTerminalMessages).values([{ sessionId: successor.id, role: "assistant", content: "da sucessora", occurredAt: at(1) }, { sessionId: session.id, role: "assistant", content: "da raiz", occurredAt: at(9) }, { sessionId: successor.id, role: "user", content: "ainda sem resposta?", occurredAt: at(2) }]);
    const loaded = await source.load(successor.id);
    expect(loaded.transcript).toEqual([{ speaker: "agent", text: "da raiz" }, { speaker: "agent", text: "da sucessora" }]);
    expect(loaded.pendingMessage).toBe("ainda sem resposta?");
  });
});
