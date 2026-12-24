import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ManualTestTriggerStep } from "../src/application/services/manual-test/manualTestTriggerStep";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { DrizzleManualTestTriggerDao } from "../src/infra/database/dao/drizzleManualTestTriggerDao";
import { taskManualTestGuides, taskRouteSwitches } from "../src/infra/database/schema";
import { seedExecutionReview } from "./execution-review-flow-support";
import { ownTask } from "./manual-test-trigger-test-support";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

const HOST_ID = "manual-test-switched-host";
const SWITCHED_SESSION = { hostId: HOST_ID, route: "prd", status: "ended", agent: "claude", model: "opus", effort: "high" };

async function switchedWorld(state: "approved" | "accepted" | "blocked") {
  const context = await world();
  await ownTask(context.setup, HOST_ID);
  const seeded = await seedExecutionReview({ setup: context.setup, decisionId: context.decisionId, state, sessionOverrides: SWITCHED_SESSION });
  await context.setup.database.insert(taskRouteSwitches).values({ taskId: context.setup.taskId, planningDecisionId: context.decisionId, sessionId: seeded.session.id, fromRoute: "prd", toRoute: "direct_execution", summary: "Mudança simples.", reasons: ["Escopo definido."], status: "confirmed", decidedByUserId: context.setup.ownerId, decidedAt: new Date(), decisionRequestKey: crypto.randomUUID() });
  const request = async () => null;
  const requested: string[] = [];
  const service = { request: async (value: { trigger: string }) => { requested.push(value.trigger); return request(); } };
  const dao = new DrizzleManualTestGuideDao(context.setup.database);
  const step = new ManualTestTriggerStep({ triggers: new DrizzleManualTestTriggerDao(context.setup.database), guides: dao, taskSets: { async load() { return null; } } as never, hostId: HOST_ID, service: service as never });
  return { ...context, ...seeded, step, requested };
}

describe("manual test trigger for a session switched from PRD to direct execution", () => {
  it.each(["approved", "accepted"] as const)("requests the guide once when the review is %s", async (state) => {
    const context = await switchedWorld(state);
    await context.step.run();
    expect(context.requested).toEqual(["direct_finished"]);
  });

  it("requests nothing while the review is blocked", async () => {
    const context = await switchedWorld("blocked");
    await context.step.run();
    expect(context.requested).toEqual([]);
  });

  it("keeps ignoring a PRD session that never switched", async () => {
    const context = await switchedWorld("approved");
    await context.setup.database.delete(taskRouteSwitches).where(eq(taskRouteSwitches.sessionId, context.session.id));
    await context.step.run();
    expect(context.requested).toEqual([]);
    expect(await context.setup.database.select().from(taskManualTestGuides)).toHaveLength(0);
  });
});
