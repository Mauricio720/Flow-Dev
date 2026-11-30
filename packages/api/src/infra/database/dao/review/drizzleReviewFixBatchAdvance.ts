import { and, eq, sql } from "drizzle-orm";
import { taskReviewCycles, taskReviewFixBatches } from "../../schema";
import type { Database } from "../../client";

export async function advanceReviewFixBatch(database: Database, input: { cycleId: string; revision: number; finished: { batchId: string; at: Date }; next: { batchId: string; sessionId: string }; stepStartedAt: Date }) {
  return database.transaction(async (tx) => {
    const [cycle] = await tx.update(taskReviewCycles).set({ executeSessionId: input.next.sessionId, stepStartedAt: input.stepStartedAt, updatedAt: input.stepStartedAt, revision: sql`${taskReviewCycles.revision} + 1` }).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.revision, input.revision))).returning({ id: taskReviewCycles.id });
    if (!cycle) return false;
    const [finished] = await tx.update(taskReviewFixBatches).set({ state: "done", finishedAt: input.finished.at }).where(and(eq(taskReviewFixBatches.id, input.finished.batchId), eq(taskReviewFixBatches.cycleId, input.cycleId), eq(taskReviewFixBatches.state, "running"))).returning({ id: taskReviewFixBatches.id });
    const [next] = await tx.update(taskReviewFixBatches).set({ state: "running", sessionId: input.next.sessionId, startedAt: input.stepStartedAt, finishedAt: null }).where(and(eq(taskReviewFixBatches.id, input.next.batchId), eq(taskReviewFixBatches.cycleId, input.cycleId), eq(taskReviewFixBatches.state, "pending"))).returning({ id: taskReviewFixBatches.id });
    if (!finished || !next) throw new Error("Review fix batch transition is inconsistent");
    return true;
  });
}
