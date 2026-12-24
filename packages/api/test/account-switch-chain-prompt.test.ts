import { afterEach, describe, expect, it } from "vitest";
import { CONTINUATION_CONVERSATION_HEADING, CONTINUATION_INSTRUCTION, CONTINUATION_INTRO, CONTINUATION_MAX_CHARS, CONTINUATION_OMITTED_NOTICE } from "../src/application/services/terminal/continuationPromptCopy";
import { taskTerminalMessages } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { ORIGINAL_PROMPT, switchWorld } from "./account-switch-support";

afterEach(closeTaskFixture);

const CONVERSATION_SIZE = 45_000;
const ROOT_MARK = "FIM-DA-RAIZ";
const FIRST_SUCCESSOR_MARK = "FIM-DA-SUCESSORA-1";

const occurrences = (text: string, part: string) => text.split(part).length - 1;
const conversationOf = (prompt: string) => prompt.slice(prompt.indexOf(`${CONTINUATION_CONVERSATION_HEADING}\n`) + CONTINUATION_CONVERSATION_HEADING.length + 1, prompt.lastIndexOf(`\n\n${CONTINUATION_INSTRUCTION}`));

describe("the prompt of a successor in a chain of switches", () => {
  it("I-1 brings the original request once and cuts the whole chain conversation once", async () => {
    const { session, onLimit, readings, pessoal, trabalho, extra, setup, written } = await switchWorld();
    await readings([[pessoal.id, 100], [trabalho.id, 10], [extra.id, 50]]);
    const root = await session();
    await setup.database.insert(taskTerminalMessages).values({ sessionId: root.id, role: "assistant", content: `${"a".repeat(CONVERSATION_SIZE)}${ROOT_MARK}`, occurredAt: new Date("2026-12-18T10:00:00Z") });
    const first = (await onLimit(root.id)) as { successorId: string };
    await setup.database.insert(taskTerminalMessages).values({ sessionId: first.successorId, role: "assistant", content: `${"b".repeat(CONVERSATION_SIZE)}${FIRST_SUCCESSOR_MARK}`, occurredAt: new Date("2026-12-18T11:00:00Z") });
    const second = (await onLimit(first.successorId)) as { successorId: string };
    const prompt = written.get(second.successorId)!;
    expect(occurrences(prompt, ORIGINAL_PROMPT)).toBe(1);
    expect(occurrences(prompt, CONTINUATION_INTRO)).toBe(1);
    const conversation = conversationOf(prompt);
    expect(conversation.startsWith(CONTINUATION_OMITTED_NOTICE)).toBe(true);
    expect(conversation.slice(CONTINUATION_OMITTED_NOTICE.length + 1).length).toBeLessThanOrEqual(CONTINUATION_MAX_CHARS);
    expect(conversation.endsWith(FIRST_SUCCESSOR_MARK)).toBe(true);
    expect(prompt.endsWith(CONTINUATION_INSTRUCTION)).toBe(true);
  });

  it("keeps the prompt of the session that failed to open when the limit comes on opening", async () => {
    const { session, onLimit, readings, pessoal, trabalho, written } = await switchWorld();
    await readings([[pessoal.id, 100], [trabalho.id, 10]]);
    const failed = await session();
    const outcome = (await onLimit(failed.id, "launch_failed")) as { successorId: string };
    expect(written.get(outcome.successorId)).toBe(ORIGINAL_PROMPT);
  });
});
