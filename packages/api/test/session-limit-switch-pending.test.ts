import { afterEach, describe, expect, it } from "vitest";
import { CONTINUATION_CONVERSATION_HEADING, CONTINUATION_PENDING_HEADING } from "../src/application/services/terminal/continuationPromptCopy";
import { ScriptedSessionRuntime } from "../src/infra/terminal/scriptedSessionRuntime";
import { messagesOf, sendMessage } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { HOLD, LIMIT_DETAIL, limitWorld, type LimitWorld } from "./session-limit-switch-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const PENDING_TEXT = "agora rode os testes";
const SETTLE_ROUNDS = 6;
const SETTLE_PAUSE_MS = 20;
const LIMIT_AFTER_MESSAGE: ScriptStep[] = [{ kind: "text", text: "Primeira resposta" }, { kind: "wait_message" }, { kind: "crash", detail: LIMIT_DETAIL, limit: true }];
const LIMIT_ON_RESUME: ScriptStep[] = [{ kind: "fail", detail: LIMIT_DETAIL, limit: true }];

const occurrences = (text: string, part: string) => text.split(part).length - 1;

async function settle(world: LimitWorld) {
  for (let round = 0; round < SETTLE_ROUNDS; round += 1) {
    await world.worker.supervisor.tick();
    await world.worker.idle();
    await new Promise((resolve) => setTimeout(resolve, SETTLE_PAUSE_MS));
  }
}

describe("message without an answer when the limit hits", () => {
  it("I-2a marks the delivered message of the turn as unanswered, once, at the end", async () => {
    const world = await limitWorld({ scripts: [LIMIT_AFTER_MESSAGE, HOLD] });
    const oldId = await world.open();
    await world.tickAndSettle();
    await sendMessage(world, oldId, PENDING_TEXT);
    await world.tickAndSettle();
    const [, successor] = await world.sessions();
    const prompt = await world.harness.context.readPrompt(successor!.id);
    expect(occurrences(prompt, PENDING_TEXT)).toBe(1);
    expect(prompt).toContain(`${CONTINUATION_PENDING_HEADING}\n${PENDING_TEXT}`);
    expect(prompt.indexOf(PENDING_TEXT)).toBeGreaterThan(prompt.indexOf(CONTINUATION_CONVERSATION_HEADING));
    expect(prompt.indexOf(PENDING_TEXT)).toBeGreaterThan(prompt.indexOf("Agente: Primeira resposta"));
  });

  it("I-2b shows the message queued before a resume that hits the limit only once", async () => {
    const world = await limitWorld({ scripts: [HOLD] });
    const sessionId = await world.open();
    await world.tickAndSettle();
    await sendMessage(world, sessionId, PENDING_TEXT);
    const runtime = new ScriptedSessionRuntime({ script: HOLD, resumeScript: LIMIT_ON_RESUME });
    await settle(Object.assign(world, { worker: world.build({ runtimes: { claude: runtime }, workerId: "worker-2", accountGate: world.gate }) }));
    const [old, successor] = await world.sessions();
    const prompt = await world.harness.context.readPrompt(successor!.id);
    expect(occurrences(prompt, PENDING_TEXT)).toBe(1);
    expect(prompt).toContain(`${CONTINUATION_PENDING_HEADING}\n${PENDING_TEXT}`);
    expect((await messagesOf(world, old!.id)).find((row) => row.content === PENDING_TEXT)).toMatchObject({ undelivered: true });
  });
});
