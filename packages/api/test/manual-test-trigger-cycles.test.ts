import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { ManualTestTriggerStep } from "../src/application/services/manual-test/manualTestTriggerStep";
import { DrizzleManualTestTriggerDao } from "../src/infra/database/dao/drizzleManualTestTriggerDao";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { taskManualTestGuides, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { ownTask } from "./manual-test-trigger-test-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("ManualTestTriggerStep cycle triggers", () => {
  it("requests a review correction after the latest guide and ignores cycles without eligible corrections", async () => {
    const review = await cycleWorld({ state: "approved", kind: "review", session: true, guide: true });
    await review.step.run();
    expect(await guides(review)).toEqual(expect.arrayContaining([expect.objectContaining({ trigger: "review_fixed", sourceCycleId: review.cycle.id })]));
    await closeTaskFixture();
    const noExecution = await cycleWorld({ state: "approved", kind: "qa", session: false, guide: true });
    await noExecution.step.run();
    expect(await guides(noExecution)).toHaveLength(1);
    await closeTaskFixture();
    const noGuide = await cycleWorld({ state: "approved", kind: "review", session: true, guide: false });
    await noGuide.step.run();
    expect(await guides(noGuide)).toHaveLength(0);
  });
  it("queues only once while generating and rejects old or repeated caveat cycles", async () => {
    const queued = await cycleWorld({ state: "approved", kind: "review", session: true, guide: true, active: true, second: true });
    await queued.step.run();
    const rows = await guides(queued);
    expect(rows.filter((row) => row.state === "queued")).toHaveLength(1);
    await closeTaskFixture();
    const old = await cycleWorld({ state: "approved", kind: "review", session: true, guide: true, guideAfterSession: true });
    await old.step.run();
    expect(await guides(old)).toHaveLength(1);
  });
  it("retries caveats only after a new QA correction session", async () => {
    const context = await cycleWorld({ state: "caveats", kind: "qa", session: true, guide: true });
    await context.step.run();
    const firstGeneration = (await guides(context)).find((row) => row.state === "generating")!;
    expect(firstGeneration.trigger).toBe("qa_fixed");
    await context.setup.database.update(taskManualTestGuides).set({ state: "ready", finishedAt: new Date() }).where(eq(taskManualTestGuides.id, firstGeneration.id));
    await context.setup.database.update(taskReviewCycles).set({ state: "accepted" }).where(eq(taskReviewCycles.id, context.cycle.id));
    const nextCycle = await addCycle(context.setup, { state: "caveats", kind: "qa" }, "manual-test-cycle-host");
    const nextSession = await addExecutionSession(context.setup, context.decisionId, nextCycle.id, "qa", "manual-test-cycle-host");
    await context.setup.database.update(taskReviewCycles).set({ executeSessionId: nextSession.id }).where(eq(taskReviewCycles.id, nextCycle.id));
    await context.step.run();
    await context.step.run();
    expect(await guides(context)).toHaveLength(3);
  });
});

async function cycleWorld(input: { state: string; kind: "review" | "qa"; session: boolean; guide: boolean; active?: boolean; second?: boolean; guideAfterSession?: boolean }) {
  const context = await world();
  const { setup, decisionId } = context;
  const hostId = "manual-test-cycle-host";
  await ownTask(setup, hostId);
  const cycle = await addCycle(setup, input, hostId);
  const session = input.session ? await addExecutionSession(setup, decisionId, cycle.id, input.kind, hostId) : null;
  if (session) await setup.database.update(taskReviewCycles).set({ executeSessionId: session.id }).where(eq(taskReviewCycles.id, cycle.id));
  if (input.guide) await addGuide(setup, hostId, session?.id ?? null, input.active ? "generating" : "ready", input.guideAfterSession ? new Date(Date.now() + 60_000) : new Date(Date.now() - 60_000));
  if (input.second) {
    const second = await addCycle(setup, { ...input, session: true, second: false }, hostId);
    const secondSession = await addExecutionSession(setup, decisionId, second.id, input.kind, hostId);
    await setup.database.update(taskReviewCycles).set({ executeSessionId: secondSession.id }).where(eq(taskReviewCycles.id, second.id));
  }
  const guidesDao = new DrizzleManualTestGuideDao(setup.database);
  const step = new ManualTestTriggerStep({ triggers: new DrizzleManualTestTriggerDao(setup.database), guides: guidesDao, taskSets: { async load() { return null; } } as never, hostId, service: { async request(value) { const current = await guidesDao.listGeneratingByHost(hostId); await guidesDao.insert({ taskId: value.taskId, projectId: value.projectId, hostId, trigger: value.trigger, sourceSessionId: value.sourceSessionId ?? null, sourceCycleId: value.sourceCycleId ?? null, actorId: setup.ownerId, agent: "claude", model: "opus", effort: "high", state: current.some((row) => row.taskId === value.taskId) ? "queued" : "generating" }); return null; } } });
  return { setup, cycle, step, decisionId };
}

async function addCycle(setup: Awaited<ReturnType<typeof world>>["setup"], input: { state: string; kind: "review" | "qa" }, hostId: string) {
  const [row] = await setup.database.insert(taskReviewCycles).values({ taskId: setup.taskId, projectId: setup.project.id, hostId, startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "high", tasksFolder: "docs/tasks", partial: false, kind: input.kind, state: input.state, endedAt: new Date() }).returning();
  return row!;
}

async function addExecutionSession(setup: Awaited<ReturnType<typeof world>>["setup"], decisionId: string, cycleId: string, kind: "review" | "qa", hostId: string) {
  const [row] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { route: "tech_spec", purpose: kind === "qa" ? "qa_execute" : "review_execute", reviewCycleId: cycleId, runtime: "flow_dev", hostId, status: "ended", endedAt: new Date(), model: "opus", effort: "high" })).returning();
  return row!;
}

async function addGuide(setup: Awaited<ReturnType<typeof world>>["setup"], hostId: string, sessionId: string | null, state: "ready" | "generating", createdAt: Date) {
  await setup.database.insert(taskManualTestGuides).values({ taskId: setup.taskId, projectId: setup.project.id, hostId, trigger: "tasks_completed", sourceSessionId: sessionId, sourceCycleId: null, actorId: setup.ownerId, agent: "claude", model: "opus", effort: "high", state, createdAt, content: state === "ready" ? "Guia" : null });
}

async function guides(context: Awaited<ReturnType<typeof cycleWorld>>) {
  return context.setup.database.select().from(taskManualTestGuides).where(eq(taskManualTestGuides.taskId, context.setup.taskId));
}
