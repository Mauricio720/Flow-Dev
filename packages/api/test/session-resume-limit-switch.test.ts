import { afterEach, describe, expect, it } from "vitest";
import { CONTINUATION_PENDING_HEADING } from "../src/application/services/terminal/continuationPromptCopy";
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
const LIMIT_ON_RESUME: ScriptStep[] = [{ kind: "fail", detail: LIMIT_DETAIL, limit: true }];

async function restartAfterQueuedMessage(world: LimitWorld, resumeScript: ScriptStep[]) {
  const sessionId = await world.open();
  await world.tickAndSettle();
  await sendMessage(world, sessionId, PENDING_TEXT);
  const runtime = new ScriptedSessionRuntime({ script: HOLD, resumeScript });
  const worker = world.build({ runtimes: { claude: runtime }, workerId: "worker-2", accountGate: world.gate });
  for (let round = 0; round < SETTLE_ROUNDS; round += 1) {
    await worker.supervisor.tick();
    await worker.idle();
    await new Promise((resolve) => setTimeout(resolve, SETTLE_PAUSE_MS));
  }
  return { sessionId, runtime };
}

describe("limit while resuming a session", () => {
  it("V-07f continues in another account with the pending message and leaves it undelivered in the old session", async () => {
    const world = await limitWorld({ scripts: [HOLD] });
    const { sessionId } = await restartAfterQueuedMessage(world, LIMIT_ON_RESUME);
    const [old, successor] = await world.sessions();
    expect(old).toMatchObject({ id: sessionId, status: "ended" });
    expect(successor).toMatchObject({ continuesSessionId: sessionId, agentAccountId: world.trabalho.id });
    const prompt = await world.harness.context.readPrompt(successor!.id);
    expect(prompt).toContain(CONTINUATION_PENDING_HEADING);
    expect(prompt).toContain(PENDING_TEXT);
    expect((await messagesOf(world, sessionId)).find((row) => row.content === PENDING_TEXT)).toMatchObject({ undelivered: true });
  });

  it("V-07g does not switch when the resume fails for a reason other than the limit", async () => {
    const world = await limitWorld({ scripts: [HOLD] });
    const { sessionId } = await restartAfterQueuedMessage(world, [{ kind: "fail", detail: "No conversation found" }]);
    expect(await world.sessions()).toHaveLength(1);
    expect((await world.sessions())[0]).toMatchObject({ id: sessionId, status: "ended", endReason: "resume_failed" });
  });

  it("V-10a keeps a manual resume of an interrupted session on its original account", async () => {
    const world = await limitWorld({ scripts: [HOLD], enabled: false });
    const { sessionId, runtime } = await restartAfterQueuedMessage(world, [{ kind: "wait_message" }]);
    expect(await world.sessions()).toHaveLength(1);
    expect(runtime.resumes).toMatchObject([{ sessionId, credentialHome: `/accounts/${world.pessoal.id}` }]);
  });
});
