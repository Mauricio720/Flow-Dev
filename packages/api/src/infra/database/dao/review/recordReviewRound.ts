import { and, eq } from "drizzle-orm";
import type { ReviewCycleWorkerDao } from "../../../../application/database/dao/reviewCycleWorkerDao";
import type { Database } from "../../client";
import { taskQaImages, taskReviewRounds } from "../../schema";

export async function recordReviewRound(database: Database, input: Parameters<ReviewCycleWorkerDao["recordReview"]>[0]) {
  await database.transaction(async (transaction) => {
    const filter = and(eq(taskReviewRounds.cycleId, input.cycleId), eq(taskReviewRounds.number, input.number));
    const [round] = await transaction.select({ id: taskReviewRounds.id }).from(taskReviewRounds).where(filter).limit(1);
    await transaction.update(taskReviewRounds).set({ verdict: input.verdict, reportPath: input.reportPath, reportVersionId: input.reportVersionId, reviewSessionId: input.reviewSessionId, reviewedAt: input.reviewedAt }).where(filter);
    if (input.images?.length && round) {
      await transaction.delete(taskQaImages).where(eq(taskQaImages.roundId, round.id));
      await transaction.insert(taskQaImages).values(input.images);
    }
  });
}
