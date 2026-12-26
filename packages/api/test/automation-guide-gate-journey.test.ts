import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { AutomationGuideGate } from "../src/application/services/automation/automationGuideGate";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { taskAcceptanceCriteria, taskExecutionReviews, taskManualTestGuides, taskTerminalEvents, taskTerminalSessions } from "../src/infra/database/schema";
import { buildManualTestTriggerStep } from "../src/infra/manualTestTriggerStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { approvedDirectWorld } from "./automation-direct-full-support";
import { bindMachine, HOME_MACHINE } from "./automation-world-support";
import { RecordingLog } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";

const ONE_MINUTE_MS = 60_000;

afterEach(closeTaskFixture);

async function directWorld(model: string | null) {
  const world = await approvedDirectWorld();
  const { database, taskId } = world.setup;
  await bindMachine(world).catch(() => undefined);
  await database.update(taskTerminalSessions).set({ model, effort: "max" }).where(eq(taskTerminalSessions.id, world.session.id));
  await database.insert(taskTerminalEvents).values({ sessionId: world.session.id, kind: "waiting", summary: "", occurredAt: new Date() });
  await database.update(taskAcceptanceCriteria).set({ decidedAt: new Date(Date.now() - ONE_MINUTE_MS) }).where(eq(taskAcceptanceCriteria.taskId, taskId));
  const review = (state: string) => database.update(taskExecutionReviews).set({ state, updatedAt: new Date() }).where(eq(taskExecutionReviews.taskId, taskId));
  await review("implementing");
  const parts = buildWorkerParts(database, { env: world.harness.env, hostId: HOME_MACHINE, tools: { has: async () => true }, log: new RecordingLog() });
  const worker = () => {
    const gate = new AutomationGuideGate();
    const trigger = gate.watch(buildManualTestTriggerStep(parts));
    const automation = buildAutomationStep(parts, gate);
    const tick = async (during: () => Promise<unknown> = async () => undefined) => {
      await trigger.run();
      await during();
      await automation.run();
    };
    return { tick, automation };
  };
  const guides = () => database.select().from(taskManualTestGuides);
  return { ...world, worker, guides, approve: () => review("approved") };
}

describe("the next stage waits for the manual test trigger", () => {
  it("V-03d waits for the direct_finished guide when the execution review ends inside the tick", async () => {
    const world = await directWorld("opus");
    const service = world.worker();
    await service.tick(world.approve);
    expect(await world.cycles()).toEqual([]);
    await service.tick();
    expect(await world.guides()).toMatchObject([{ trigger: "direct_finished" }]);
    await service.tick();
    expect(await world.cycles()).toEqual([]);
    await world.setup.database.update(taskManualTestGuides).set({ state: "ready" });
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended" });
    await service.tick();
    expect(await world.cycles()).toMatchObject([{ kind: "regression" }]);
  });

  it("V-03d starts on the very next tick when there is no guide to write", async () => {
    const world = await directWorld(null);
    const service = world.worker();
    await service.tick(world.approve);
    expect(await world.cycles()).toEqual([]);
    await service.tick();
    expect(await world.cycles()).toMatchObject([{ kind: "regression" }]);
    expect(await world.guides()).toEqual([]);
  });

  it("V-03d keeps waiting for the trigger after a restart and then goes on", async () => {
    const world = await directWorld(null);
    await world.worker().tick(world.approve);
    const restarted = world.worker();
    await restarted.automation.run();
    await restarted.automation.run();
    expect(await world.cycles()).toEqual([]);
    await restarted.tick();
    expect(await world.cycles()).toMatchObject([{ kind: "regression" }]);
  });
});
