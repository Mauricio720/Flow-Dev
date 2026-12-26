import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskAutomations } from "../src/infra/database/schema";
import { ManualStartGuard } from "../src/application/services/automation/manualStartGuard";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { automationSupport, seedAutomation } from "./automation-support";
import { composedStepWorld } from "./automation-composed-step-support";
import { automationRow } from "./automation-engine-support";
import { manualCalls } from "./automation-manual-support";
import { taskPublications, taskSessionPlanRuns } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

describe("manual stage start guard", () => {
  it("V-06g V-06h rejects manual starts only while automation is running", async () => {
    const { setup, close } = await automationSupport();
    try {
      const guard = new ManualStartGuard(new DrizzleAutomationDao(setup.database));
      await expect(guard.requireManual(setup.taskId)).resolves.toBeUndefined();
      const automation = await seedAutomation(setup);
      await expect(guard.requireManual(setup.taskId)).rejects.toMatchObject({ reason: "automation_running" });
      await setup.database.update(taskAutomations).set({ state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: setup.ownerId }).where(eq(taskAutomations.id, automation.id));
      await expect(guard.requireManual(setup.taskId)).resolves.toBeUndefined();
    } finally { await close(); }
  });
});

const REFUSED = "automation_running";
const INACTIVE = [["paused", { state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana" }], ["cancelled", { state: "cancelled", endedAt: new Date() }], ["absent", null]] as const;

const reasonOf = (call: () => Promise<unknown>) => call().then(() => "accepted", (error) => error.reason as string);

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("manual stage starts through the real controllers", () => {
  it("V-06g refuses every manual start and request while running, with no effect", async () => {
    const world = await composedStepWorld({ stage: "review" });
    const { refusable } = manualCalls(world);
    const before = await automationRow(world);
    for (const [name, call] of Object.entries(refusable)) expect([name, await reasonOf(call)]).toEqual([name, REFUSED]);
    expect(await world.cycles()).toEqual([]);
    expect(await world.setup.database.select().from(taskPublications)).toEqual([]);
    expect(await world.setup.database.select().from(taskSessionPlanRuns)).toEqual([]);
    expect(await automationRow(world)).toEqual(before);
  });

  it("V-06g accepts stopping the stage that the automation started", async () => {
    const world = await composedStepWorld({ stage: "review" });
    await world.step.run();
    const [cycle] = await world.cycles();
    await manualCalls(world).request("review", "stop", cycle);
    expect((await world.cycles())[0]).toMatchObject({ pendingAction: "stop" });
  });

  it("V-06g accepts pausing the plan run that the automation started", async () => {
    const world = await composedStepWorld({ stage: "execution" }, {});
    await world.step.run();
    const [run] = await world.setup.database.select().from(taskSessionPlanRuns);
    await manualCalls(world).plan.pause(world.actor, { ...world.scope, revision: run!.revision });
    expect(await world.setup.database.select().from(taskSessionPlanRuns)).toMatchObject([{ state: "paused" }]);
  });

  it.each(INACTIVE)("V-06h does not refuse manual starts with the automation %s", async (_name, automation) => {
    const world = await composedStepWorld(automation);
    const { refusable } = manualCalls(world);
    expect(await reasonOf(refusable["review.start"]!)).toBe("accepted");
    for (const [name, call] of Object.entries(refusable)) expect([name, await reasonOf(call)]).not.toEqual([name, REFUSED]);
    expect((await world.cycles()).map((cycle) => cycle.kind)).toContain("review");
  });
});
