import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PREPARING_DOCUMENT_NOTE } from "../src/application/services/terminal/sessionNotes";
import { comprehensionRequests, taskTerminalSessions } from "../src/infra/database/schema";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { cycle, messagesOf, scopeOf, sendMessage, workerWorld, type WorkerWorld } from "./session-worker-support";
import { recordedDeliveries } from "./support/notificationPoints";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const SPEC_PATH = "docs/specs/login/spec.md";
const SETTLED = { timeout: 8_000, interval: 50 };
const writeSpec: ScriptStep[] = [{ kind: "hook", payload: { hook_event_name: "PostToolUse", tool_name: "Skill", tool_input: { skill: "flow-dev:spec-writer" } } }, { kind: "write_file", path: SPEC_PATH, content: "# Login\n" }, { kind: "text", text: "A spec está pronta." }, { kind: "end_turn" }];

const statusOf = async (world: WorkerWorld, id: string) => (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, id)))[0]!.status;
const requestsOf = (world: WorkerWorld) => world.setup.database.select().from(comprehensionRequests);
const contentsOf = async (world: WorkerWorld, id: string) => (await messagesOf(world, id)).map(({ content }) => content);

async function deliveredSpec(steps: ScriptStep[] = writeSpec) {
  const world = await workerWorld({ script: steps });
  const id = await world.open();
  await cycle(world);
  return { world, id };
}

async function heldSpec() {
  const held = await deliveredSpec();
  expect(await statusOf(held.world, held.id)).toBe("running");
  expect(await requestsOf(held.world)).toMatchObject([{ state: "queued" }]);
  return held;
}

describe("turn end of a session that delivers a document", () => {
  it("gives the turn back only when the experience is ready", async () => {
    const { world, id } = await deliveredSpec();
    expect((await requestsOf(world)).map(({ state, sourceRef }) => [state, sourceRef.split(":")[0]])).toEqual([["queued", "spec"]]);
    expect(await statusOf(world, id)).toBe("running");
    await vi.waitFor(async () => expect((await contentsOf(world, id)).sort()).toEqual(["A spec está pronta.", PREPARING_DOCUMENT_NOTE]), SETTLED);
    expect(await recordedDeliveries(world.setup.database)).toEqual([]);
    await world.setup.database.update(comprehensionRequests).set({ state: "ready" });
    await vi.waitFor(async () => expect(await statusOf(world, id)).toBe("waiting"), SETTLED);
    await world.settle();
    expect((await recordedDeliveries(world.setup.database)).map(({ kind }) => kind)).toEqual(["EV-06"]);
  });

  it("gives the turn back when the experience fails", async () => {
    const { world, id } = await heldSpec();
    await world.setup.database.update(comprehensionRequests).set({ state: "failed", reason: "usage_limit" });
    await vi.waitFor(async () => expect(await statusOf(world, id)).toBe("waiting"), SETTLED);
  });

  it("answers a message sent during the preparation without waiting for the experience", async () => {
    const { world, id } = await deliveredSpec([...writeSpec, { kind: "wait_message" }, { kind: "text", text: "Resposta." }]);
    await sendMessage(world, id, "Uma dúvida");
    await cycle(world);
    expect(await contentsOf(world, id)).toContain("Resposta.");
    expect(await statusOf(world, id)).toBe("running");
    expect((await requestsOf(world))[0]!.state).toBe("queued");
  });

  it("ends the session at once during the preparation", async () => {
    const { world, id } = await heldSpec();
    await world.harness.caller.session.end(scopeOf(world, id));
    await cycle(world);
    expect(await statusOf(world, id)).toBe("ended");
  });

  it("does not hold a turn that wrote no document", async () => {
    const { world, id } = await deliveredSpec([{ kind: "text", text: "Oi." }, { kind: "end_turn" }]);
    expect(await statusOf(world, id)).toBe("waiting");
    expect(await contentsOf(world, id)).toEqual(["Oi."]);
  });
});
