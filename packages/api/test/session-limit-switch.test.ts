import { afterEach, describe, expect, it } from "vitest";
import { SWITCH_OLD_NOTE, SWITCH_SUCCESSOR_NOTE } from "../src/application/services/agent-accounts/accountSwitchCopy";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { messagesOf } from "./session-worker-support";
import { requestsOf } from "./session-interaction-support";
import { HOLD, LIMIT_AT_START, LIMIT_DETAIL, LIMIT_IN_TURN, limitWorld } from "./session-limit-switch-support";

const QUESTION = [{ question: "Como ligar?", header: "Troca", multiSelect: false, options: [{ label: "Opt-in", description: "por trabalho" }, { label: "Sempre", description: "em todos" }] }];

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("limit on opening and during a turn with the switch on", () => {
  it("V-07a replaces a session that hit the limit on opening with a successor that carries the original prompt", async () => {
    const world = await limitWorld({ scripts: [LIMIT_AT_START, HOLD] });
    const oldId = await world.open();
    const original = await world.harness.context.readPrompt(oldId);
    await world.tickAndSettle();
    const [old, successor] = await world.sessions();
    expect(old).toMatchObject({ id: oldId, status: "launch_failed", launchError: SWITCH_OLD_NOTE, agentAccountId: world.pessoal.id });
    expect(successor).toMatchObject({ continuesSessionId: oldId, agentAccountId: world.trabalho.id, status: "running" });
    expect(await world.harness.context.readPrompt(successor!.id)).toBe(original);
    expect(world.runtime.starts.map((start) => [start.sessionId, start.credentialHome])).toEqual([[oldId, `/accounts/${world.pessoal.id}`], [successor!.id, `/accounts/${world.trabalho.id}`]]);
  });

  it("V-07b ends a session that hit the limit in a turn (not resumable) and continues it with the conversation", async () => {
    const world = await limitWorld({ scripts: [LIMIT_IN_TURN, HOLD] });
    const oldId = await world.open();
    await world.tickAndSettle();
    const [old, successor] = await world.sessions();
    expect(old).toMatchObject({ status: "ended", endReason: SWITCH_OLD_NOTE });
    const prompt = await world.harness.context.readPrompt(successor!.id);
    expect(prompt).toContain("Agente: Resposta parcial");
    expect(prompt).toContain("Continue a partir do estado atual dos arquivos do trabalho");
    expect(world.runtime.starts[1]!.prompt).toBe(prompt);
    expect((await messagesOf(world, oldId)).filter((row) => row.role === "system").map((row) => row.content)).toEqual([SWITCH_OLD_NOTE]);
    expect((await messagesOf(world, successor!.id)).filter((row) => row.role === "system").map((row) => row.content)).toEqual([SWITCH_SUCCESSOR_NOTE]);
  });

  it("V-07c skips the first account when the successor also hits the limit", async () => {
    const world = await limitWorld({ scripts: [LIMIT_IN_TURN, LIMIT_IN_TURN, HOLD] });
    await world.open();
    await world.tickAndSettle();
    const rows = await world.sessions();
    expect(rows.map((row) => row.agentAccountId)).toEqual([world.pessoal.id, world.trabalho.id, world.extra.id]);
    expect(rows.map((row) => row.status)).toEqual(["ended", "ended", "running"]);
  });

  it("V-07d fails the successor like today when its account is logged out and does not switch again", async () => {
    const world = await limitWorld({ scripts: [LIMIT_IN_TURN, HOLD] });
    world.logOut(world.trabalho.id);
    await world.open();
    await world.tickAndSettle();
    const rows = await world.sessions();
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ status: "launch_failed", agentAccountId: world.trabalho.id });
  });

  it("V-07e cancels the pending question of the old session and brings it into the prompt", async () => {
    const world = await limitWorld({ scripts: [[{ kind: "ask", questions: QUESTION }], HOLD] });
    const oldId = await world.open();
    await world.worker.supervisor.tick();
    await world.settle();
    expect((await requestsOf(world.setup, oldId)).map((request) => request.status)).toEqual(["pending"]);
    world.runtime.starts[0]!.handlers.onExit({ kind: "crashed", detail: LIMIT_DETAIL, limit: true });
    await world.tickAndSettle();
    expect((await requestsOf(world.setup, oldId)).map((request) => request.status)).toEqual(["cancelled"]);
    const [, successor] = await world.sessions();
    expect(await world.harness.context.readPrompt(successor!.id)).toContain("Como ligar?");
  });
});
