import { afterEach, describe, expect, it, vi } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { expectRefusedBy, workRows } from "./work-machine-rows-support";
import { transferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function notebookWithPlan(state: string) {
  const world = await transferWorld();
  const run = await world.plan(state);
  const notebook = await machineCallers(world.setup, NOTEBOOK);
  return { ...world, run, plan: notebook.tasks.plan, scope: scopeOfWork(world.setup), before: await workRows(world.setup.database) };
}

describe("V-02b plan actions from a machine that is not the owner", () => {
  it("V-02b refuses saving the plan", async () => {
    const { plan, scope, setup, before } = await notebookWithPlan("paused");
    await expectRefusedBy("casa", plan.save({ ...scope, version: 1, items: [] }));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02b refuses starting the plan", async () => {
    const { plan, scope, setup, before } = await notebookWithPlan("completed");
    await expectRefusedBy("casa", plan.run.start({ ...scope, requestKey: crypto.randomUUID() }));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02b refuses pausing a running plan", async () => {
    const { plan, scope, setup, run, before } = await notebookWithPlan("running");
    await expectRefusedBy("casa", plan.run.pause({ ...scope, revision: run.revision }));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02b refuses resuming a paused plan", async () => {
    const { plan, scope, setup, run, before } = await notebookWithPlan("paused");
    await expectRefusedBy("casa", plan.run.resume({ ...scope, revision: run.revision }));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("I-3 logs the distinct plan actions that were refused", async () => {
    const { plan, scope, run } = await notebookWithPlan("running");
    const refused = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expectRefusedBy("casa", plan.save({ ...scope, version: 1, items: [] }));
    await expectRefusedBy("casa", plan.run.pause({ ...scope, revision: run.revision }));
    expect(refused.mock.calls.map(([event]) => event)).toEqual(["[work_machine.refused]", "[work_machine.refused]"]);
    expect(refused.mock.calls.map(([, event]) => JSON.parse(String(event)).action)).toEqual(["plan.save", "plan.pause"]);
  });
});
