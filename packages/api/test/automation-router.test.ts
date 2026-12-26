import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createAutomationRouter } from "../src/routers/automation";
import { taskMachines } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { automationRows, automationWorld, bindMachine, HOME_MACHINE, seedCycle, worldConfig, type AutomationWorld } from "./automation-world-support";

const MUTATION_LIMIT_MS = 2_000;
const SEVEN_TASKS = Array.from({ length: 7 }, (_, index) => `task_0${index + 1}`);

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

function callerOf(world: AutomationWorld, userId: string, hostId = HOME_MACHINE) {
  const controller = world.controllerOn(hostId);
  return createAutomationRouter(() => controller).createCaller({ principal: { userId, sessionId: world.setup.sessionId }, requestId: "automation-router-test" });
}

function mutations(world: AutomationWorld, caller: ReturnType<typeof callerOf>, revision: number) {
  const change = { ...world.scope, revision };
  return [() => caller.start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig }), () => caller.pause(change), () => caller.resume(change), () => caller.update({ ...change, config: { ...worldConfig, roundLimit: 9 } }), () => caller.cancel(change)];
}

async function refusals(world: AutomationWorld, caller: ReturnType<typeof callerOf>, revision: number) {
  const reasons = [];
  for (const mutation of mutations(world, caller, revision)) reasons.push(await mutation().then(() => "accepted", (error) => error.cause?.reason));
  return reasons;
}

describe("tasks.automation router", () => {
  it("V-02i routes read and mutation calls through the automation controller", async () => {
    const world = await automationWorld();
    const caller = callerOf(world, world.setup.ownerId);
    expect((await caller.get(world.scope)).eligibility).toEqual({ available: true, reason: null });
    const started = await caller.start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig });
    expect((await caller.pause({ ...world.scope, revision: started.revision })).state).toBe("paused");
    expect((await caller.get(world.scope)).automation).toMatchObject({ id: started.id, state: "paused" });
  });

  it("V-06f answers every mutation in under 2 s with seven tasks and three cycles", async () => {
    const world = await automationWorld({ ids: SEVEN_TASKS, items: [{ taskIds: SEVEN_TASKS }] });
    for (const state of ["accepted", "approved", "stopped"]) await seedCycle(world, state);
    const caller = callerOf(world, world.setup.ownerId);
    const timed = async <T>(mutation: () => Promise<T>) => {
      const startedAt = performance.now();
      const result = await mutation();
      expect(performance.now() - startedAt).toBeLessThan(MUTATION_LIMIT_MS);
      return result;
    };
    let { revision } = await timed(() => caller.start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig }));
    ({ revision } = await timed(() => caller.pause({ ...world.scope, revision })));
    ({ revision } = await timed(() => caller.resume({ ...world.scope, revision })));
    ({ revision } = await timed(() => caller.update({ ...world.scope, revision, config: { ...worldConfig, roundLimit: 4 } })));
    expect((await timed(() => caller.cancel({ ...world.scope, revision }))).state).toBe("cancelled");
  });

  it.each(["running", "paused"] as const)("V-02i refuses the five mutations of the operator on another machine while %s", async (state) => {
    const world = await automationWorld();
    await bindMachine(world);
    const owner = callerOf(world, world.setup.ownerId);
    const started = await owner.start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig });
    const revision = state === "paused" ? (await owner.pause({ ...world.scope, revision: started.revision })).revision : started.revision;
    const before = await automationRows(world);
    expect(await refusals(world, callerOf(world, world.setup.ownerId, NOTEBOOK), revision)).toEqual(Array(5).fill("work_on_other_machine"));
    expect(await automationRows(world)).toEqual(before);
  });

  it("V-02i lets a reader only read and hides the work from an outsider", async () => {
    const world = await automationWorld();
    const owner = callerOf(world, world.setup.ownerId);
    const started = await owner.start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig });
    const before = await automationRows(world);
    await world.setup.authorize(world.setup.readerId);
    const reader = callerOf(world, world.setup.readerId);
    expect(await refusals(world, reader, started.revision)).toEqual(Array(5).fill("operator_required"));
    expect((await reader.get(world.scope)).automation).toMatchObject({ id: started.id, state: "running" });
    const outsider = callerOf(world, crypto.randomUUID());
    expect((await refusals(world, outsider, started.revision)).includes("accepted")).toBe(false);
    await expect(outsider.get(world.scope)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await automationRows(world)).toEqual(before);
  });

  it("V-02i accepts the operator again once the work returns to the requesting machine", async () => {
    const world = await automationWorld();
    await bindMachine(world, NOTEBOOK);
    await expect(callerOf(world, world.setup.ownerId).start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig })).rejects.toMatchObject({ cause: { reason: "work_on_other_machine" } });
    expect(await automationRows(world)).toEqual([]);
    await world.setup.database.delete(taskMachines).where(eq(taskMachines.taskId, world.setup.taskId));
    expect((await callerOf(world, world.setup.ownerId).start({ ...world.scope, requestKey: crypto.randomUUID(), config: worldConfig })).state).toBe("running");
  });
});
