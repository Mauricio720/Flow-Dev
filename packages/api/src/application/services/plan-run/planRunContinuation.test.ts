import { describe, expect, it, vi } from "vitest";
import type { PlanRunTurnState } from "../../database/dao/planRunWorkerDao";
import { PlanRunContinuation } from "./planRunContinuation";

const TURN_ENDED = new Date("2026-12-06T16:36:55Z");
const BEFORE = new Date("2026-12-06T16:30:00Z");
const ENDED_TURN: PlanRunTurnState = { lastTurnEndedAt: TURN_ENDED, lastUserMessageAt: BEFORE, queued: false, lastAssistantText: "Faltam 03.3 e 03.4." };
const TARGET = { taskId: "task", runId: "run", sessionId: "session", openNumbers: ["03"] };

function continuationWith(turn: PlanRunTurnState, createdSequence: boolean[] = [true]) {
  const insertUserMessage = vi.fn();
  for (const created of createdSequence) insertUserMessage.mockResolvedValueOnce({ created });
  const log = { runSessionContinued: vi.fn() };
  const continuation = new PlanRunContinuation({ worker: { turnState: vi.fn().mockResolvedValue(turn) }, messages: { insertUserMessage }, log });
  return { continuation, insertUserMessage, log };
}

describe("PlanRunContinuation", () => {
  it("asks the session to go on with its open tasks when its turn ended without a question", async () => {
    const { continuation, insertUserMessage, log } = continuationWith(ENDED_TURN);
    expect(await continuation.continueSession(TARGET)).toBe("sent");
    expect(insertUserMessage).toHaveBeenCalledWith(expect.objectContaining({ sessionId: "session", content: expect.stringContaining("(03)") }));
    expect(log.runSessionContinued).toHaveBeenCalledWith(expect.objectContaining({ session: "session", attempt: 1 }));
  });

  it("uses the second attempt once the first was already sent", async () => {
    const { continuation, insertUserMessage } = continuationWith(ENDED_TURN, [false, true]);
    expect(await continuation.continueSession(TARGET)).toBe("sent");
    const keys = insertUserMessage.mock.calls.map(([input]) => input.requestKey);
    expect(new Set(keys).size).toBe(2);
  });

  it("gives up after both attempts were used", async () => {
    const { continuation } = continuationWith(ENDED_TURN, [false, false]);
    expect(await continuation.continueSession(TARGET)).toBe("exhausted");
  });

  it("sends nothing while a message is queued or the agent has not answered the last one", async () => {
    const queued = continuationWith({ ...ENDED_TURN, queued: true });
    const unanswered = continuationWith({ ...ENDED_TURN, lastUserMessageAt: TURN_ENDED });
    expect(await queued.continuation.continueSession(TARGET)).toBe("pending");
    expect(await unanswered.continuation.continueSession(TARGET)).toBe("pending");
    expect(queued.insertUserMessage).not.toHaveBeenCalled();
    expect(unanswered.insertUserMessage).not.toHaveBeenCalled();
  });

  it("leaves the session alone when its last answer ends with a question", async () => {
    const { continuation, insertUserMessage } = continuationWith({ ...ENDED_TURN, lastAssistantText: "Posso remover a coluna antiga?\n" });
    expect(await continuation.continueSession(TARGET)).toBe("question");
    expect(insertUserMessage).not.toHaveBeenCalled();
  });

  it("asks a session that never received a message to continue", async () => {
    const { continuation } = continuationWith({ lastTurnEndedAt: TURN_ENDED, lastUserMessageAt: null, queued: false, lastAssistantText: null });
    expect(await continuation.continueSession(TARGET)).toBe("sent");
  });
});
