import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { ManualTestTriggerStep } from "../src/application/services/manual-test/manualTestTriggerStep";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { DrizzleManualTestTriggerDao } from "../src/infra/database/dao/drizzleManualTestTriggerDao";
import { DrizzleWorkTransferDao } from "../src/infra/database/dao/machines/drizzleWorkTransferDao";
import { taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { ownTask, seedManualTestTaskSet } from "./manual-test-trigger-test-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";
import { CASA, NOTEBOOK } from "./two-machines-support";

afterEach(closeTaskFixture);

async function finishedWorkInCasa() {
  const context = await world();
  const { setup, decisionId } = context;
  await ownTask(setup, CASA);
  await seedManualTestTaskSet(setup, true, false);
  const ended = { runtime: "flow_dev", hostId: CASA, status: "ended", endedAt: new Date(), agent: "claude", model: "opus", effort: "high" };
  await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { ...ended, purpose: "plan_item" }));
  const [cycle] = await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: CASA, startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "high", tasksFolder: "docs/tasks", partial: false, kind: "review", state: "approved", endedAt: new Date() }).returning();
  const [execution] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { ...ended, purpose: "review_execute", route: "tech_spec", reviewCycleId: cycle!.id })).returning();
  await setup.database.update(taskReviewCycles).set({ executeSessionId: execution!.id }).where(eq(taskReviewCycles.id, cycle!.id));
  return context;
}

async function requestsOf(context: Awaited<ReturnType<typeof finishedWorkInCasa>>, hostId: string) {
  const requested: string[] = [];
  const service = { request: async (value: { trigger: string }) => { requested.push(value.trigger); return null; } };
  const { database } = context.setup;
  await new ManualTestTriggerStep({ triggers: new DrizzleManualTestTriggerDao(database), guides: new DrizzleManualTestGuideDao(database), taskSets: { async load() { return null; } } as never, hostId, service: service as never }).run();
  return requested;
}

describe("the manual test guide after the work is brought to another machine", () => {
  it("V-06f is not created by the new owner nor by the previous one for work that had already finished", async () => {
    const context = await finishedWorkInCasa();
    const { database, taskId, ownerId } = context.setup;
    const triggers = new DrizzleManualTestTriggerDao(database);
    expect(await triggers.settledSessions(CASA)).toHaveLength(1);
    expect(await triggers.settledCycles(CASA)).toHaveLength(1);
    const outcome = await new DrizzleWorkTransferDao(database).transfer({ taskId, destinationHostId: NOTEBOOK, actorId: ownerId, version: 1, force: false });
    expect(outcome).toMatchObject({ kind: "transferred" });
    for (const hostId of [NOTEBOOK, CASA]) {
      expect(await triggers.settledSessions(hostId)).toEqual([]);
      expect(await triggers.settledCycles(hostId)).toEqual([]);
      expect(await requestsOf(context, hostId)).toEqual([]);
    }
  });
});
