import { expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewFixBatches, taskTerminalSessions } from "../src/infra/database/schema";
import { tickUntil } from "./review-cycle-sessions-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";
import { NEXT_REPORT, ONE, REPORT, STAGE } from "./review-fix-batches-failure-support";

export function registerRoundRecoveryTest() {
  it("V-07f opens a new session with the same choice when its label session ended between rounds", async () => {
    const reviewScript = [...reviewFixBatchReportScript(REPORT, ONE), { kind: "wait_message" as const }, { kind: "write_file" as const, path: NEXT_REPORT, content: ONE }, { kind: "write_file" as const, path: STAGE, content: `etapa: execute\nrelatorio: ${NEXT_REPORT}\n` }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const executeScript = () => [{ kind: "write_file" as const, path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" as const }, { kind: "wait_message" as const }];
    const world = await reviewCycleWorkerWorld(reviewScript, executeScript);
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2);
    const [oldSession] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.purpose, "review_execute"));
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: world.worker.clock.now() }).where(eq(taskTerminalSessions.id, oldSession!.id));
    await tickUntil(world, (current) => current.state === "reviewing" && current.round === 3);
    const batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id));
    const roundTwoBatch = batches.find(({ round }) => round === 2)!;
    const executions = sessions.filter(({ purpose }) => purpose === "review_execute");
    expect(roundTwoBatch.sessionId).not.toBe(oldSession!.id);
    expect(executions.map(({ agent, model, effort }) => [agent, model, effort])).toEqual([["claude", "sonnet", "high"], ["claude", "sonnet", "high"]]);
  });
}
