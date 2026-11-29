import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewFixBatchDao } from "../src/infra/database/dao/review/drizzleReviewFixBatchDao";
import { closeTaskFixture } from "./task-api-support";
import { reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";
import { sessionValues } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

const CHOICE = { agent: "claude" as const, model: "opus", effort: "high" };
const BATCHES = [1, 2, 3].map((number) => ({ position: number, number, label: "backend", complexity: "medium", findings: `Achado ${number}` }));

async function startedCycle() {
  const world = await reviewCycleWorld();
  await seedReviewTasks(world);
  const reviewCycle = await world.service.start(reviewInput(world));
  return { ...world, reviewCycle };
}

async function constraint(operation: Promise<unknown>) {
  try {
    await operation;
    return null;
  } catch (error) {
    return (error as { cause?: { constraint_name?: string } }).cause?.constraint_name ?? "other";
  }
}

describe("review fix batch DAO", () => {
  it("V-05f refuses a second running batch for the same cycle", async () => {
    const { setup, reviewCycle } = await startedCycle();
    const dao = new DrizzleReviewFixBatchDao(setup.database);
    await dao.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: BATCHES.slice(0, 2) });
    const [first, second] = await dao.listBatches(reviewCycle.id);
    await setup.database.update(taskReviewFixBatches).set({ state: "running" }).where(eq(taskReviewFixBatches.id, first!.id));
    expect(await constraint(setup.database.update(taskReviewFixBatches).set({ state: "running" }).where(eq(taskReviewFixBatches.id, second!.id)))).toBe("task_review_fix_batches_running_cycle_unique");
  });

  it("V-10c saves a round idempotently", async () => {
    const { setup, reviewCycle } = await startedCycle();
    const dao = new DrizzleReviewFixBatchDao(setup.database);
    await dao.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: BATCHES });
    await dao.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: BATCHES });
    expect((await dao.listBatches(reviewCycle.id)).map((batch) => batch.number)).toEqual([1, 2, 3]);
  });

  it("V-10d rejects labels and complexities outside the database constraints", async () => {
    const { setup, reviewCycle } = await startedCycle();
    const dao = new DrizzleReviewFixBatchDao(setup.database);
    expect(await constraint(setup.database.insert(taskReviewFixLabels).values({ cycleId: reviewCycle.id, label: "x".repeat(33), agent: "claude", model: "opus", effort: "high", chosen: true }))).toBe("task_review_fix_labels_label_check");
    expect(await constraint(setup.database.insert(taskReviewFixBatches).values({ cycleId: reviewCycle.id, round: 1, position: 1, label: "backend", complexity: "huge", findings: "" }))).toBe("task_review_fix_batches_complexity_check");
  });

  it("V-10e keeps the first fallback choice when ensuring the same label twice", async () => {
    const { setup, reviewCycle } = await startedCycle();
    const dao = new DrizzleReviewFixBatchDao(setup.database);
    const first = await dao.ensureLabel({ cycleId: reviewCycle.id, label: "database", choice: CHOICE });
    const second = await dao.ensureLabel({ cycleId: reviewCycle.id, label: "database", choice: { agent: "codex", model: "gpt-5", effort: "low" } });
    expect(first).toMatchObject({ label: "database", agent: "claude", model: "opus", effort: "high", chosen: false });
    expect(second).toEqual(first);
    expect(await dao.listLabels(reviewCycle.id)).toMatchObject([{ label: "(padrão)", chosen: false }, { label: "database", chosen: false }]);
  });

  it("V-10f advances only the matching cycle revision and atomically switches running batches", async () => {
    const { setup, reviewCycle, decisionId } = await startedCycle();
    const dao = new DrizzleReviewFixBatchDao(setup.database);
    await dao.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: BATCHES.slice(0, 2) });
    const [first, second] = await dao.listBatches(reviewCycle.id);
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "review_execute" })).returning();
    const sessionId = session!.id;
    const at = new Date("2026-11-28T12:00:00Z");
    await dao.startBatch({ cycleId: reviewCycle.id, batchId: first!.id, sessionId, at });
    expect(await dao.advanceBatch({ cycleId: reviewCycle.id, revision: 0, finished: { batchId: first!.id, at }, next: { batchId: second!.id, sessionId }, stepStartedAt: at })).toBe(false);
    expect(await dao.listBatches(reviewCycle.id)).toMatchObject([{ state: "running" }, { state: "pending" }]);
    expect(await dao.advanceBatch({ cycleId: reviewCycle.id, revision: reviewCycle.revision, finished: { batchId: first!.id, at }, next: { batchId: second!.id, sessionId }, stepStartedAt: at })).toBe(true);
    expect(await dao.listBatches(reviewCycle.id)).toMatchObject([{ state: "done", finishedAt: at }, { state: "running", sessionId, startedAt: at }]);
    const [cycle] = await setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, reviewCycle.id));
    expect(cycle).toMatchObject({ executeSessionId: sessionId, revision: reviewCycle.revision + 1 });
  });

  it("V-10g skips pending and running batches while preserving completed batches", async () => {
    const { setup, reviewCycle } = await startedCycle();
    const dao = new DrizzleReviewFixBatchDao(setup.database);
    await dao.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: BATCHES });
    const [done, running, pending] = await dao.listBatches(reviewCycle.id);
    await setup.database.update(taskReviewFixBatches).set({ state: "done" }).where(eq(taskReviewFixBatches.id, done!.id));
    await setup.database.update(taskReviewFixBatches).set({ state: "running" }).where(eq(taskReviewFixBatches.id, running!.id));
    await dao.skipPending(reviewCycle.id);
    expect((await dao.listBatches(reviewCycle.id)).map((batch) => [batch.state, batch.finishedAt])).toEqual([["done", null], ["skipped", null], ["skipped", null]]);
  });
});
