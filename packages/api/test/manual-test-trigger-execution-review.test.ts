import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ManualTestTriggerStep } from "../src/application/services/manual-test/manualTestTriggerStep";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { DrizzleManualTestTriggerDao } from "../src/infra/database/dao/drizzleManualTestTriggerDao";
import { taskManualTestGuides, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { seedExecutionReview, setReviewState } from "./execution-review-flow-support";
import { ownTask } from "./manual-test-trigger-test-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

const HOST_ID = "manual-test-trigger-host";
const WAITING_EXECUTION = { hostId: HOST_ID, status: "waiting", endedAt: null, agent: "claude", model: "opus", effort: "high" };

async function reviewedWorld(state: Parameters<typeof seedExecutionReview>[0]["state"]) {
  const context = await world();
  await ownTask(context.setup, HOST_ID);
  const seeded = await seedExecutionReview({ setup: context.setup, decisionId: context.decisionId, state, sessionOverrides: WAITING_EXECUTION });
  const dao = new DrizzleManualTestGuideDao(context.setup.database);
  const request = async (value: { taskId: string; projectId: string; trigger: never; sourceSessionId?: string | null; sourceCycleId?: string | null }) => {
    const generating = await dao.listGeneratingByHost(HOST_ID);
    await dao.insert({ taskId: value.taskId, projectId: value.projectId, hostId: HOST_ID, trigger: value.trigger, sourceSessionId: value.sourceSessionId ?? null, sourceCycleId: value.sourceCycleId ?? null, actorId: context.setup.ownerId, agent: "claude", model: "opus", effort: "high", state: generating.some((row) => row.taskId === value.taskId) ? "queued" : "generating" });
    return null;
  };
  const step = new ManualTestTriggerStep({ triggers: new DrizzleManualTestTriggerDao(context.setup.database), guides: dao, taskSets: { async load() { return null; } } as never, hostId: HOST_ID, service: { request } as never });
  const guides = () => context.setup.database.select().from(taskManualTestGuides).where(eq(taskManualTestGuides.taskId, context.setup.taskId));
  return { ...context, ...seeded, step, guides, dao };
}

describe("manual test trigger with an execution review", () => {
  it.each(["implementing", "reviewing", "fixing", "blocked"] as const)("V-09e requests nothing while the execution review is %s", async (state) => {
    const context = await reviewedWorld(state);
    await context.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: new Date() }).where(eq(taskTerminalSessions.id, context.session.id));
    await context.step.run();
    expect(await context.guides()).toHaveLength(0);
  });

  it("V-09e requests once when the review becomes approved and not again on later ticks", async () => {
    const context = await reviewedWorld("fixing");
    await context.step.run();
    expect(await context.guides()).toHaveLength(0);
    await setReviewState(context.setup, context.review.id, "approved");
    await context.step.run();
    await context.step.run();
    expect(await context.guides()).toMatchObject([{ trigger: "direct_finished", sourceSessionId: context.session.id }]);
  });

  it("V-09e requests once when the pendencies are accepted", async () => {
    const context = await reviewedWorld("accepted");
    await context.step.run();
    await context.step.run();
    expect(await context.guides()).toHaveLength(1);
  });

  it("V-10d requests again after a QA correction in the new flow", async () => {
    const context = await reviewedWorld("approved");
    await context.step.run();
    const [cycle] = await context.setup.database.insert(taskReviewCycles).values({ taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: HOST_ID, startedBy: context.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "high", tasksFolder: "docs/specs/aviso", partial: false, kind: "qa", state: "approved", endedAt: new Date() }).returning();
    const [execution] = await context.setup.database.insert(taskTerminalSessions).values(sessionValues(context.setup, context.decisionId, { route: "tech_spec", purpose: "qa_execute", reviewCycleId: cycle!.id, runtime: "flow_dev", hostId: HOST_ID, status: "ended", endedAt: new Date(Date.now() + 60_000), model: "opus", effort: "high" })).returning();
    await context.setup.database.update(taskReviewCycles).set({ executeSessionId: execution!.id }).where(eq(taskReviewCycles.id, cycle!.id));
    await context.step.run();
    expect((await context.guides()).map((guide) => guide.trigger).sort()).toEqual(["direct_finished", "qa_fixed"]);
  });
});
