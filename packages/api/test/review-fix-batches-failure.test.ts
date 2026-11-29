import { afterEach, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { batchRetryPrompt, batchStartPrompt } from "../src/application/services/review/reviewPrompts";
import { cycleAtCurrentTime, tickUntil } from "./review-cycle-sessions-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";
import { restartedWorker } from "./session-worker-support";
import { tickBuilt } from "./review-cycle-recovery-support";
import { failedWorld, requestRetry, REPORT, STAGE, SINGLE, THREE } from "./review-fix-batches-failure-support";
import { registerRoundRecoveryTest } from "./review-fix-batches-round-recovery";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("review fix batch failure and retry", () => {
  it.each([null, 3])("V-07a/b keeps the running batch when the stage is missing or names the wrong batch (%s)", async (wrongBatch) => {
    const world = await failedWorld(wrongBatch);
    const [running] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.state, "running"));
    const expected = "A sessão de correção do lote 2 (backend) terminou sem atualizar docs/specs/login/reviews/etapa.md.";
    expect(world.failed.failure).toBe(expected);
    expect(running).toMatchObject({ number: 2, state: "running" });
    expect(world.worker.log.entries.find(({ event }) => event === "[review] step_failed")?.fields).toMatchObject({ number: 2, label: "backend", reason: expected });
  });

  it("V-07c retries only the running batch in its live label session", async () => {
    const execute = [
      { kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
      { kind: "end_turn" as const }, { kind: "wait_message" as const },
      { kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 2\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
    ];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, SINGLE), { kind: "wait_message" }], execute);
    await tickUntil(world, (current) => current.state === "failed");
    const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.reviewCycle.id));
    const [batch] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.state, "running"));
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, batch!.sessionId!));
    await requestRetry(world);
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const allBatches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewFixBatches.position));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id));
    expect(allBatches.map(({ number, state }) => [number, state])).toEqual([[1, "done"], [2, "done"]]);
    expect(sessions.filter(({ purpose }) => purpose === "review_execute")).toHaveLength(1);
    expect(world.worker.log.entries.some(({ event, fields }) => event === "[review] step_continued" && fields.sessionId === session!.id && fields.round === cycle!.round)).toBe(true);
    const messages = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, session!.id));
    expect(messages.some(({ content }) => content.includes(batchRetryPrompt({ reportPath: REPORT, batchNumber: 2 })))).toBe(true);
    await cycleAtCurrentTime(world.worker);
  });

  it("V-07d replaces an ended label session and keeps its stored choice", async () => {
    let executor = 0;
    const script = () => executor++ === 0 ? [
      { kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const },
      { kind: "end_turn" as const }, { kind: "wait_message" as const },
    ] : [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 2\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, SINGLE), { kind: "wait_message" }], script);
    await tickUntil(world, (current) => current.state === "failed");
    const [oldBatch] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.state, "running"));
    const oldSessionId = oldBatch!.sessionId!;
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: world.worker.clock.now() }).where(eq(taskTerminalSessions.id, oldSessionId));
    await requestRetry(world);
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const retriedBatch = (await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id))).find(({ number }) => number === 2);
    const [label] = await world.setup.database.select().from(taskReviewFixLabels).where(eq(taskReviewFixLabels.label, "backend"));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id));
    expect(retriedBatch?.sessionId).not.toBe(oldSessionId);
    expect(label?.sessionId).toBe(retriedBatch?.sessionId);
    expect(sessions.filter(({ purpose }) => purpose === "review_execute").map(({ agent, model, effort }) => [agent, model, effort])).toEqual([["claude", "sonnet", "high"], ["claude", "sonnet", "high"]]);
    expect(await world.harness.context.readPrompt(retriedBatch!.sessionId!)).toContain(batchStartPrompt({ reportPath: REPORT, batchNumber: 2 }));
  });

  it("V-07e resumes the persisted running batch after the worker is rebuilt", async () => {
    const execute = [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, SINGLE), { kind: "wait_message" }], execute);
    for (let tick = 0; tick < 12; tick += 1) {
      await cycleAtCurrentTime(world.worker);
      const running = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.state, "running"));
      if (running[0]?.number === 2) break;
    }
    const before = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    const built = await restartedWorker(world.worker);
    await tickBuilt(world, built.worker);
    const after = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    const executions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id));
    expect(after.map(({ id, state, sessionId }) => [id, state, sessionId])).toEqual(before.map(({ id, state, sessionId }) => [id, state, sessionId]));
    expect(executions.filter(({ purpose }) => purpose === "review_execute")).toHaveLength(1);
  });

  registerRoundRecoveryTest();
});
