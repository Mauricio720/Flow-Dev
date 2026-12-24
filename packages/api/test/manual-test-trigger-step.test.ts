import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { ManualTestTriggerStep } from "../src/application/services/manual-test/manualTestTriggerStep";
import { TaskSetLoader } from "../src/application/services/tasks-set/taskSetLoader";
import { DrizzleManualTestTriggerDao } from "../src/infra/database/dao/drizzleManualTestTriggerDao";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { DrizzleTaskSetReadDao } from "../src/infra/database/dao/artifacts/drizzleTaskSetReadDao";
import { taskAcceptanceCriteria, taskArtifacts, taskManualTestGuides, taskTerminalEvents, taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { ownTask, seedManualTestTaskSet } from "./manual-test-trigger-test-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("ManualTestTriggerStep PRD trigger", () => {
  it("requests once after all captured tasks are complete, including standalone plan_item sessions", async () => {
    const context = await setup(true, true);
    await context.step.run();
    await context.step.run();
    const guides = await context.setup.database.select().from(taskManualTestGuides).where(eq(taskManualTestGuides.taskId, context.setup.taskId));
    expect(guides).toHaveLength(1);
    expect(guides[0]).toMatchObject({ trigger: "tasks_completed", sourceSessionId: context.session.id, agent: "claude", model: "opus", effort: "high" });
  });
  it("does not request for pending tasks, an unreadable task set, or an empty set", async () => {
    const incomplete = await setup(false, true);
    await incomplete.step.run();
    expect(await guidesFor(incomplete)).toHaveLength(0);
    await closeTaskFixture();
    const unreadable = await setup(true, false);
    await unreadable.step.run();
    expect(await guidesFor(unreadable)).toHaveLength(0);
    await closeTaskFixture();
    const empty = await setup(true, true, {}, true);
    await empty.step.run();
    expect(await guidesFor(empty)).toHaveLength(0);
  });
  it("regenerates after a newer plan session, ignores an older session, and recognizes direct execution completion", async () => {
    const retried = await setup(true, true);
    await seedGuide(retried, new Date(Date.now() - 60_000));
    await retried.step.run();
    expect(await guidesFor(retried)).toHaveLength(2);
    await closeTaskFixture();
    const stale = await setup(true, true);
    const settled = await new DrizzleManualTestTriggerDao(stale.setup.database).settledSessions("manual-test-trigger-host");
    await seedGuide(stale, new Date(settled[0]!.settledAt.getTime() + 1_000));
    await stale.step.run();
    expect(await guidesFor(stale)).toHaveLength(1);
    await closeTaskFixture();
    const direct = await setup(false, false, { purpose: "route", route: "direct_execution", status: "ended", endedAt: new Date() });
    await approveDirectCriteria(direct);
    await direct.step.run();
    expect(await guidesFor(direct)).toMatchObject([{ trigger: "direct_finished", sourceSessionId: direct.session.id }]);
  });
  it("does not request for an ended direct route without approved criteria", async () => {
    const direct = await setup(false, false, { purpose: "route", route: "direct_execution", status: "ended", endedAt: new Date() });
    await direct.step.run();
    expect(await guidesFor(direct)).toHaveLength(0);
  });
  it("does not count a waiting session again when it later ends", async () => {
    const context = await setup(true, true);
    await context.step.run();
    await context.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: new Date(Date.now() + 60_000) }).where(eq(taskTerminalSessions.id, context.session.id));
    await context.step.run();
    expect(await guidesFor(context)).toHaveLength(1);
  });
  it("ignores a complete task set settled before the persistent cutoff", async () => {
    const context = await setup(true, true, {}, false, new Date("2020-01-01T00:00:00.000Z"));
    await context.step.run();
    expect(await guidesFor(context)).toHaveLength(0);
  });
});

async function setup(complete: boolean, includeSet: boolean, sessionOverrides: Record<string, unknown> = {}, empty = false, eventAt = new Date()) {
  const { setup, decisionId } = await world();
  await ownTask(setup, "manual-test-trigger-host");
  const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "plan_item", status: "waiting", runtime: "flow_dev", hostId: "manual-test-trigger-host", agent: "codex", model: "gpt-5.1-codex", effort: "medium", ...sessionOverrides })).returning();
  if (session!.status === "waiting") await setup.database.insert(taskTerminalEvents).values({ sessionId: session!.id, kind: "waiting", summary: "Turno concluído", occurredAt: eventAt });
  if (includeSet) await seedManualTestTaskSet(setup, complete, empty);
  const dao = new DrizzleManualTestGuideDao(setup.database);
  const step = new ManualTestTriggerStep({ triggers: new DrizzleManualTestTriggerDao(setup.database), guides: dao, taskSets: new TaskSetLoader(new DrizzleTaskSetReadDao(setup.database)), hostId: "manual-test-trigger-host", service: { async request(input) { await dao.insert({ taskId: input.taskId, projectId: input.projectId, hostId: input.hostId, trigger: input.trigger, sourceSessionId: input.sourceSessionId ?? null, sourceCycleId: input.sourceCycleId ?? null, actorId: setup.ownerId, agent: "claude", model: "opus", effort: "high", state: "generating" }); return null; } } });
  return { setup, decisionId, session: session!, step };
}

async function seedGuide(context: Awaited<ReturnType<typeof setup>>, createdAt: Date) {
  await context.setup.database.insert(taskManualTestGuides).values({ taskId: context.setup.taskId, projectId: context.setup.project.id, hostId: "manual-test-trigger-host", trigger: "tasks_completed", sourceSessionId: context.session.id, sourceCycleId: null, actorId: context.setup.ownerId, agent: "claude", model: "opus", effort: "high", state: "ready", createdAt, content: "guia pronta" });
}

async function approveDirectCriteria(context: Awaited<ReturnType<typeof setup>>) {
  const [artifact] = await context.setup.database.insert(taskArtifacts).values({ taskId: context.setup.taskId, projectId: context.setup.project.id, relativePath: "docs/specs/manual-test/criterios.md" }).returning();
  await context.setup.database.insert(taskAcceptanceCriteria).values({ taskId: context.setup.taskId, planningDecisionId: context.decisionId, sessionId: context.session.id, path: "docs/specs/manual-test/criterios.md", artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: context.setup.ownerId, decidedAt: new Date("2020-01-01T00:00:00.000Z"), decisionRequestKey: crypto.randomUUID() });
  await context.setup.database.insert(taskTerminalEvents).values({ sessionId: context.session.id, kind: "waiting", summary: "Turno concluído", occurredAt: new Date() });
}

async function guidesFor(context: Awaited<ReturnType<typeof setup>>) {
  return context.setup.database.select().from(taskManualTestGuides).where(eq(taskManualTestGuides.taskId, context.setup.taskId));
}
