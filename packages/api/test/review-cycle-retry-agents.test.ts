import { afterEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { taskReviewFixBatches, taskReviewFixLabels, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { advance, cycleAtCurrentTime, row, WAIT } from "./review-cycle-sessions-support";
import { cycle } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { failedWorld, type ReviewWorld } from "./review-fix-batches-failure-support";

const SONNET = { agent: "claude", model: "sonnet", effort: "high" } as const;
const OPUS_HIGH = { agent: "claude", model: "opus", effort: "high" } as const;
const ONE_SECOND_MS = 1000;
const FIX_LABEL = "backend";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function retryWith(world: ReviewWorld, choice: { agent: "claude" | "codex"; model: string; effort: string }) {
  const current = await row(world);
  await world.service.request({ taskId: world.setup.taskId, cycleId: current.id, revision: current.revision, action: "retry", choice, by: world.setup.ownerId, at: world.worker.clock.now() });
}

async function sessionOf(world: ReviewWorld, sessionId: string) {
  return (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)))[0]!;
}

describe("review retry with another model", () => {
  it("opens the failed review step in a new session with the chosen model", async () => {
    const world = await reviewCycleWorkerWorld(WAIT, WAIT);
    await cycle(world.worker);
    await advance(world.worker);
    const reviewing = await row(world);
    await new DrizzleSessionControlDao(world.setup.database).requestInterrupt(reviewing.reviewSessionId!, new Date(reviewing.stepStartedAt!.getTime() + ONE_SECOND_MS));
    await cycle(world.worker);
    expect(await row(world)).toMatchObject({ state: "failed" });
    await retryWith(world, SONNET);
    await cycleAtCurrentTime(world.worker);
    const retried = await row(world);
    expect(retried).toMatchObject({ state: "reviewing", stepRole: "review", reviewerModel: "sonnet", reviewerEffort: "high" });
    expect(retried.reviewSessionId).not.toBe(reviewing.reviewSessionId);
    expect(await sessionOf(world, retried.reviewSessionId!)).toMatchObject({ purpose: "review", agent: "claude", model: "sonnet", effort: "high" });
  });

  it("opens the failed fix batch in a new session with the chosen model and keeps it for the label", async () => {
    const world = await failedWorld(null);
    const before = await row(world);
    await retryWith(world, OPUS_HIGH);
    await cycleAtCurrentTime(world.worker);
    const retried = await row(world);
    const [batch] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.state, "running"));
    const [label] = await world.setup.database.select().from(taskReviewFixLabels).where(and(eq(taskReviewFixLabels.cycleId, world.reviewCycle.id), eq(taskReviewFixLabels.label, FIX_LABEL)));
    expect(retried).toMatchObject({ state: "executing", stepRole: "execute", executorModel: before.executorModel });
    expect(retried.executeSessionId).not.toBe(before.executeSessionId);
    expect(batch!.sessionId).toBe(retried.executeSessionId);
    expect(label).toMatchObject({ model: "opus", effort: "high", chosen: true, sessionId: retried.executeSessionId });
    expect(await sessionOf(world, retried.executeSessionId!)).toMatchObject({ purpose: "review_execute", model: "opus", effort: "high" });
  });

  it("keeps the same session when the chosen model did not change", async () => {
    const world = await failedWorld(null);
    const before = await row(world);
    await retryWith(world, { agent: before.executorAgent, model: before.executorModel, effort: before.executorEffort } as never);
    await cycleAtCurrentTime(world.worker);
    expect((await row(world)).executeSessionId).toBe(before.executeSessionId);
  });
});
