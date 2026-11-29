import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { readReviewProgress } from "../src/infra/database/dao/assigned-issues/reviewProgressReads";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleReviewFixBatchDao } from "../src/infra/database/dao/review/drizzleReviewFixBatchDao";
import { closeTaskFixture } from "./task-api-support";
import { EXECUTOR, reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";
import { sessionValues } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

const DEFAULT = { agent: "codex" as const, model: "gpt-5", effort: "high" };
const BACKEND = { agent: "claude" as const, model: "opus", effort: "max" };
const AT = new Date("2026-11-28T12:00:00Z");
const BATCHES = [
  { position: 1, number: 1, label: "backend", complexity: "medium", findings: "Validar entrada" },
  { position: 2, number: 2, label: "backend", complexity: "high", findings: "Erro sem tipo" },
  { position: 3, number: 3, label: "refactor", complexity: null, findings: "Extrair função" },
];

async function executingCycle() {
  const world = await reviewCycleWorld();
  await seedReviewTasks(world);
  const reviewCycle = await world.service.start(reviewInput(world, { fixes: { default: EXECUTOR, byType: [{ type: "backend", choice: BACKEND }] } }));
  const { database } = world.setup;
  await database.insert(taskReviewRounds).values({ cycleId: reviewCycle.id, number: 1, verdict: "rejected" });
  await database.update(taskReviewCycles).set({ state: "executing", stepRole: "execute", executorAgent: DEFAULT.agent, executorModel: DEFAULT.model, executorEffort: DEFAULT.effort }).where(eq(taskReviewCycles.id, reviewCycle.id));
  const [session] = await database.insert(taskTerminalSessions).values(sessionValues(world.setup, world.decisionId, { purpose: "review_execute" })).returning();
  return { ...world, reviewCycle, sessionId: session!.id, batches: new DrizzleReviewFixBatchDao(database), view: () => new DrizzleReviewCycleDao(database).view(reviewCycle.id) };
}

type Executing = Awaited<ReturnType<typeof executingCycle>>;

async function runSecondBatch(world: Executing) {
  const { reviewCycle, batches, sessionId } = world;
  await batches.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: BATCHES });
  const [first, second] = await batches.listBatches(reviewCycle.id);
  await batches.startBatch({ cycleId: reviewCycle.id, batchId: first!.id, sessionId, at: AT });
  await batches.finishBatch({ cycleId: reviewCycle.id, batchId: first!.id, at: AT });
  await batches.startBatch({ cycleId: reviewCycle.id, batchId: second!.id, sessionId, at: AT });
}

describe("review fix batches read", () => {
  it("V-12a lists the round batches with state, choice and the current batch", async () => {
    const world = await executingCycle();
    await runSecondBatch(world);
    const view = await world.view();
    expect(view!.rounds[0]!.batches).toEqual([
      { position: 1, number: 1, label: "backend", complexity: "medium", findings: "Validar entrada", choice: BACKEND, state: "done", sessionId: world.sessionId },
      { position: 2, number: 2, label: "backend", complexity: "high", findings: "Erro sem tipo", choice: BACKEND, state: "running", sessionId: world.sessionId },
      { position: 3, number: 3, label: "refactor", complexity: null, findings: "Extrair função", choice: DEFAULT, state: "pending", sessionId: null },
    ]);
    expect(view!.step.batch).toEqual({ position: 2, total: 3, number: 2, label: "backend", agent: "claude" });
  });

  it("V-12a shows the running batch as failed and the skipped batch as skipped", async () => {
    const world = await executingCycle();
    await runSecondBatch(world);
    await world.setup.database.update(taskReviewFixBatches).set({ state: "skipped" }).where(eq(taskReviewFixBatches.position, 3));
    await world.setup.database.update(taskReviewCycles).set({ state: "failed" }).where(eq(taskReviewCycles.id, world.reviewCycle.id));
    expect((await world.view())!.rounds[0]!.batches.map((batch) => batch.state)).toEqual(["done", "failed", "skipped"]);
  });

  it("V-12a keeps a legacy cycle without batches", async () => {
    const world = await executingCycle();
    const view = await world.view();
    expect(view!.rounds[0]!.batches).toEqual([]);
    expect(view!.step.batch).toBeNull();
  });

  it("V-12b describes the whole report with the default choice", async () => {
    const world = await executingCycle();
    const { reviewCycle, batches, sessionId } = world;
    await batches.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: [{ position: 1, number: null, label: "(padrão)", complexity: null, findings: "" }] });
    const [whole] = await batches.listBatches(reviewCycle.id);
    await batches.startBatch({ cycleId: reviewCycle.id, batchId: whole!.id, sessionId, at: AT });
    const view = await world.view();
    expect(view!.step.batch).toEqual({ position: 1, total: 1, number: null, label: "(padrão)", agent: "codex" });
    expect(view!.rounds[0]!.batches[0]).toMatchObject({ number: null, label: "(padrão)", choice: DEFAULT, state: "running" });
  });

  it("V-12c shows the agent of the running batch in the active work list", async () => {
    const world = await executingCycle();
    const { reviewCycle, batches, sessionId, setup } = world;
    await setup.database.update(taskReviewCycles).set({ executorAgent: EXECUTOR.agent, executorModel: EXECUTOR.model, executorEffort: EXECUTOR.effort }).where(eq(taskReviewCycles.id, reviewCycle.id));
    await setup.database.insert(taskReviewFixLabels).values({ cycleId: reviewCycle.id, label: "refactor", agent: "codex", model: "gpt-5", effort: "high", chosen: true });
    const progress = async () => (await readReviewProgress(setup.database, [setup.taskId])).get(setup.taskId)?.executor;
    expect(await progress()).toBe("claude");
    await batches.saveBatches({ cycleId: reviewCycle.id, round: 1, batches: [BATCHES[0]!, { ...BATCHES[2]!, position: 2, number: 2 }] });
    const [first, second] = await batches.listBatches(reviewCycle.id);
    await batches.startBatch({ cycleId: reviewCycle.id, batchId: first!.id, sessionId, at: AT });
    expect(await progress()).toBe("claude");
    await batches.finishBatch({ cycleId: reviewCycle.id, batchId: first!.id, at: AT });
    await batches.startBatch({ cycleId: reviewCycle.id, batchId: second!.id, sessionId, at: AT });
    expect(await progress()).toBe("codex");
  });

});
