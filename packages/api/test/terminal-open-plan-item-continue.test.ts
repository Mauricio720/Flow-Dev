import { afterEach, describe, expect, it, vi } from "vitest";
import { itemRow, sessionsOf, startItem } from "./plan-open-support";
import { seedItemSession, seedStoredPlan, seedTaskSet } from "./plan-support";
import { workerWorld } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, openInput } from "./terminal-support";

const SONNET_LOW = { agent: "claude", model: "sonnet", effort: "low" } as const;

afterEach(async () => {
  vi.restoreAllMocks();
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

async function interruptedItem(world: Awaited<ReturnType<typeof workerWorld>>) {
  await seedTaskSet(world, { ids: ["task_01"] });
  const { items } = await seedStoredPlan(world, { items: [{ taskIds: ["task_01"] }] });
  const old = await seedItemSession(world, { itemId: items[0]!.id, status: "interrupted" });
  return { item: items[0]!, old };
}

describe("tasks.terminal.open continuing an interrupted plan session", () => {
  it("shows the item as interrupted and offers the remaining tasks with a note to continue from the current state", async () => {
    const world = await workerWorld();
    const { item } = await interruptedItem(world);
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    const view = await world.harness.caller.plan.get(scope);
    expect(view.items[0]).toMatchObject({ state: "interrupted", started: true });
    const preview = await world.harness.caller.terminal.preflight({ ...scope, purpose: { kind: "plan_item", planItemId: item.id } });
    expect(preview.prompt).toContain("Uma sessão anterior já trabalhou nessas tarefas");
  });

  it("opens a new session with the new choice, saves it on the item and asks the interrupted session to end", async () => {
    const world = await workerWorld();
    const { item, old } = await interruptedItem(world);
    const purpose = { kind: "plan_item", planItemId: item.id, choice: SONNET_LOW };
    const { sessionId } = await world.harness.caller.terminal.open({ ...openInput(world.setup, { allowAdditional: false }), purpose } as never);
    const sessions = await sessionsOf(world);
    expect(sessions.find((row) => row.id === sessionId)).toMatchObject({ planItemId: item.id, agent: "claude", model: "sonnet", effort: "low" });
    expect(sessions.find((row) => row.id === old.id)?.endRequestedAt).toBeInstanceOf(Date);
    expect(await itemRow(world, item.id)).toMatchObject({ model: "sonnet", effort: "low" });
  });

  it("keeps the choice of an ended item when no new choice is sent, and does not end any other session", async () => {
    const world = await workerWorld();
    await seedTaskSet(world, { ids: ["task_01"] });
    const { items } = await seedStoredPlan(world, { items: [{ taskIds: ["task_01"] }] });
    await seedItemSession(world, { itemId: items[0]!.id, status: "ended" });
    const { sessionId } = await startItem(world, { kind: "plan_item", planItemId: items[0]!.id });
    expect((await sessionsOf(world)).find((row) => row.id === sessionId)).toMatchObject({ model: "opus" });
    expect(await itemRow(world, items[0]!.id)).toMatchObject({ model: "opus" });
  });
});
