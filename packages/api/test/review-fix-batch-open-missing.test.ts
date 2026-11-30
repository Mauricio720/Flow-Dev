import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { batchStartPrompt } from "../src/application/services/review/reviewPrompts";
import { taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewFixBatchDao } from "../src/infra/database/dao/review/drizzleReviewFixBatchDao";
import { cycleAtCurrentTime } from "./review-cycle-sessions-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { FOLDER } from "./plan-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });
const REPORT = `${FOLDER}/reviews/review-004.md`;
const PLAN = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | refactor | high | API | Serviço | — |"].join("\n");

describe("review fix batch missing-session recovery", () => {
  it("stores the reopened session on its running batch and label", async () => {
    const choice = { agent: "claude" as const, model: "sonnet", effort: "low" };
    const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, PLAN), { kind: "wait_message" }], [{ kind: "wait_message" }], {}, { default: choice, byType: [{ type: "refactor", choice }] });
    let batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    for (let tick = 0; tick < 20 && !batches.some(({ state }) => state === "running"); tick += 1) {
      await cycleAtCurrentTime(world.worker);
      batches = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    }
    const batch = batches.find(({ state }) => state === "running")!;
    await world.setup.database.update(taskReviewFixBatches).set({ sessionId: null }).where(eq(taskReviewFixBatches.id, batch.id));
    await world.setup.database.update(taskReviewFixLabels).set({ sessionId: null }).where(eq(taskReviewFixLabels.cycleId, world.reviewCycle.id));
    await world.setup.database.update(taskReviewCycles).set({ executeSessionId: null }).where(eq(taskReviewCycles.id, world.reviewCycle.id));
    await cycleAtCurrentTime(world.worker);
    const [reopened] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.id, batch.id));
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, reopened!.sessionId!));
    const label = await new DrizzleReviewFixBatchDao(world.setup.database).fixLabel({ cycleId: world.reviewCycle.id, label: "refactor" });
    expect(reopened!.sessionId).toEqual(expect.any(String));
    expect(label?.sessionId).toBe(reopened!.sessionId);
    expect([session!.agent, session!.model, session!.effort]).toEqual(["claude", "sonnet", "low"]);
    expect(await world.harness.context.readPrompt(session!.id)).toContain(batchStartPrompt({ reportPath: REPORT, batchNumber: 1 }));
  });
});
