import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import { REVIEW_TWICE, cycleRow, sessionsOf } from "./review-cycle-rounds-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { tickUntil } from "./review-cycle-sessions-support";
import { seedAutomation } from "./automation-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("review round limit", () => {
  it("records a rejected limit round without starting correction work", async () => {
    const world = await reviewCycleWorkerWorld(REVIEW_TWICE);
    await seedAutomation(world.setup, { stageRules: { roundLimit: 1, acceptCaveats: false } });
    await tickUntil(world, (row) => row.state === "failed");
    expect(await cycleRow(world)).toMatchObject({ state: "failed", stepRole: "execute", failureCode: "round_limit", round: 1, stepStartedAt: null });
    expect((await world.setup.database.select({ verdict: taskReviewRounds.verdict }).from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.reviewCycle.id)))).toMatchObject([{ verdict: "rejected" }]);
    expect((await sessionsOf(world)).map((session) => session.purpose)).toEqual(["review"]);
  });

  it("applies the limit to an adopted cycle already at round five", async () => {
    const world = await reviewCycleWorkerWorld(REVIEW_TWICE);
    await world.setup.database.update(taskReviewCycles).set({ round: 5 }).where(eq(taskReviewCycles.id, world.reviewCycle.id));
    await seedAutomation(world.setup, { stageRules: { roundLimit: 3, acceptCaveats: false } });
    await tickUntil(world, (row) => row.state === "failed");
    expect(await cycleRow(world)).toMatchObject({ state: "failed", stepRole: "execute", failureCode: "round_limit", round: 5 });
    expect((await sessionsOf(world)).map((session) => session.purpose)).toEqual(["review"]);
  });

  it("keeps manual review behavior unchanged without an active automation", async () => {
    const world = await reviewCycleWorkerWorld(REVIEW_TWICE);
    await tickUntil(world, (row) => row.state === "executing");
    expect(await cycleRow(world)).toMatchObject({ state: "executing", stepRole: "execute", failureCode: null });
    expect((await sessionsOf(world)).map((session) => session.purpose)).toEqual(["review", "review_execute"]);
  });
});
