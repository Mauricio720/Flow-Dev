import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskPlanningDecisions, taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { qaCycleWorld } from "./qa-cycle-support";
import { publicationBlockReason } from "../src/application/services/publication/publicationRules";
import { EXECUTOR, seedCycle } from "./qa-cycle-start-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const APPROVED_REGRESSION = { state: "approved", code: "current" } as const;

describe("QA cycle start service", () => {
  it("closes the gate for a newer review while retaining the previous QA", async () => {
    const world = await qaCycleWorld();
    const qa = await seedCycle({ world, kind: "qa", state: "approved" });
    const review = await seedCycle({ world, state: "reviewing", startedAt: new Date("2026-12-01T00:00:00Z") });
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    const get = () => world.callerFor(world.setup.ownerId).qa.get(scope);
    expect(await get()).toMatchObject({ gate: { open: false, reason: "review_active" }, cycle: { id: qa.id } });
    await world.setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, review.id));
    expect(await get()).toMatchObject({ gate: { open: true, reason: null }, cycle: { id: qa.id } });
    await world.setup.database.update(taskReviewCycles).set({ state: "stopped" }).where(eq(taskReviewCycles.id, review.id));
    expect(await get()).toMatchObject({ gate: { open: false, reason: "review_not_approved" }, cycle: { id: qa.id } });
  });
  it("V-04a requires an approved review and creates the initial QA planning turn", async () => {
    const world = await qaCycleWorld();
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "qa_gate_closed" });
    const review = await seedCycle({ world });
    const started = await world.service.start(world.input());
    const [qa] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId));
    expect(qa).toMatchObject({ kind: "qa", state: "reviewing", round: 1, stepRole: "qa_plan", partial: false, tasksFolder: review.tasksFolder });
  });

  it("V-04b rejects a stopped review and names an active review cycle", async () => {
    const stopped = await qaCycleWorld();
    await seedCycle({ world: stopped, state: "stopped" });
    await expect(stopped.service.start(stopped.input())).rejects.toMatchObject({ reason: "qa_gate_closed" });
    const active = await qaCycleWorld();
    await seedCycle({ world: active, state: "reviewing" });
    await expect(active.service.start(active.input())).rejects.toMatchObject({ reason: "review_cycle_active" });
  });

  it("V-04c defaults to session choices until QA exists and then uses the latest QA only", async () => {
    const world = await qaCycleWorld();
    expect(await world.service.defaults(world.setup.taskId)).toEqual({ qa: { agent: "claude", model: "opus", effort: "medium" }, executor: { agent: "claude", model: "opus", effort: "medium" } });
    await seedCycle({ world, kind: "qa", reviewer: { agent: "claude", model: "sonnet", effort: "high" } });
    await seedCycle({ world, reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "opus", effort: "max" }, startedAt: new Date("2026-12-01T00:00:00Z") });
    expect(await world.service.defaults(world.setup.taskId)).toEqual({ qa: { agent: "claude", model: "sonnet", effort: "high" }, executor: EXECUTOR });
  });

  it("V-04d returns the open-session count and starts only after confirmation", async () => {
    const world = await qaCycleWorld();
    await seedCycle({ world });
    const [decision] = await world.setup.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, world.setup.taskId));
    await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: world.clone, dirty: false, status: "running" });
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "qa_sessions_open", fieldErrors: { count: "1" } });
    const started = await world.service.start(world.input({ confirmOpenSessions: true }));
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId))).toHaveLength(1);
  });

  it("V-04f applies the actual terminal guard when a QA skill is unavailable", async () => {
    const world = await qaCycleWorld({ missingSkills: ["qa-report"] });
    await seedCycle({ world });
    await expect(world.service.start(world.input())).rejects.toMatchObject({ reason: "skill_missing" });
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.kind, "qa"))).toHaveLength(0);
  });

  it("V-04e exposes the read and start procedures with operator authorization and opens no session", async () => {
    const world = await qaCycleWorld();
    await seedCycle({ world });
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId };
    const request = world.input();
    const apiInput = { ...scope, requestKey: request.requestKey, qa: request.qa, executor: request.executor, confirmOpenSessions: request.confirmOpenSessions };
    expect(await world.callerFor(world.setup.ownerId).qa.get(scope)).toMatchObject({ gate: { open: true, reason: null }, cycle: null });
    await world.setup.authorize(world.setup.readerId);
    await expect(world.callerFor(world.setup.readerId).qa.start(apiInput)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const started = await world.callerFor(world.setup.ownerId).qa.start(apiInput);
    expect(await world.callerFor(world.setup.ownerId).qa.get(scope)).toMatchObject({ gate: { open: false, reason: "qa_active" }, cycle: { id: started.cycleId, stepRole: "qa_plan", pending: false, needsAnswer: false } });
    expect(await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, started.cycleId))).toHaveLength(0);
    expect(await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, started.cycleId))).toHaveLength(1);
  });

  it("V-04j keeps publication gated only by the latest Review while QA state changes", async () => {
    const world = await qaCycleWorld();
    const review = await seedCycle({ world, state: "accepted" });
    const latestReview = await new DrizzleReviewCycleDao(world.setup.database).findLatest(world.setup.taskId);
    const before = publicationBlockReason({ hasIssue: true, workClosed: false, publishing: false, sessionBusy: false, executionReview: null, regression: APPROVED_REGRESSION, latestCycle: latestReview });
    const qa = await seedCycle({ world, kind: "qa" });
    await world.setup.database.update(taskReviewCycles).set({ state: "failed" }).where(eq(taskReviewCycles.id, qa.id));
    const afterReview = await new DrizzleReviewCycleDao(world.setup.database).findLatest(world.setup.taskId);
    const after = publicationBlockReason({ hasIssue: true, workClosed: false, publishing: false, sessionBusy: false, executionReview: null, regression: APPROVED_REGRESSION, latestCycle: afterReview });
    expect([latestReview?.id, afterReview?.id, before, after]).toEqual([review.id, review.id, null, null]);
  });
});
