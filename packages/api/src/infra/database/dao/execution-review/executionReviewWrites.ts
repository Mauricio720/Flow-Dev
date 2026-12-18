import { and, eq, inArray, sql } from "drizzle-orm";
import type { CreateExecutionReviewInput, ExecutionReviewRecord, RecordRoundInput, StartRoundInput } from "../../../../application/database/dao/executionReviewDao";
import type { Database } from "../../client";
import { taskExecutionReviewRounds, taskExecutionReviews } from "../../schema";
import { applyReviewEffects } from "./executionReviewEffects";
import { findReview } from "./executionReviewReads";

const IMPLEMENTING = "implementing";
const REVIEWING = "reviewing";
const FIXING = "fixing";
const STARTABLE_STATES = [IMPLEMENTING, FIXING];

export async function createReview(database: Database, input: CreateExecutionReviewInput): Promise<ExecutionReviewRecord> {
  const reviewer = input.reviewer;
  const choice = reviewer.mode === "other" ? { reviewerAgent: reviewer.agent, reviewerModel: reviewer.model, reviewerEffort: reviewer.effort } : {};
  await database.insert(taskExecutionReviews).values({ taskId: input.taskId, executionSessionId: input.executionSessionId, reviewerMode: reviewer.mode, ...choice }).onConflictDoNothing();
  return await findReview(database, eq(taskExecutionReviews.executionSessionId, input.executionSessionId)) as ExecutionReviewRecord;
}

async function moveReview(database: Database, input: { reviewId: string; from: string[]; to: string; bumpRound?: boolean }) {
  const round = input.bumpRound ? sql`${taskExecutionReviews.round} + 1` : taskExecutionReviews.round;
  const filter = and(eq(taskExecutionReviews.id, input.reviewId), inArray(taskExecutionReviews.state, input.from));
  const [row] = await database.update(taskExecutionReviews).set({ state: input.to, round, updatedAt: new Date() }).where(filter).returning({ id: taskExecutionReviews.id });
  return row ?? null;
}

export async function startReviewRound(database: Database, input: StartRoundInput) {
  return database.transaction(async (tx) => {
    const scoped = tx as unknown as Database;
    if (!await moveReview(scoped, { reviewId: input.reviewId, from: STARTABLE_STATES, to: REVIEWING, bumpRound: true })) return null;
    await applyReviewEffects(scoped, input.effects);
    return findReview(scoped, eq(taskExecutionReviews.id, input.reviewId));
  });
}

export async function recordReviewRound(database: Database, input: RecordRoundInput) {
  return database.transaction(async (tx) => {
    const scoped = tx as unknown as Database;
    const review = await findReview(scoped, eq(taskExecutionReviews.id, input.reviewId));
    if (review?.state !== REVIEWING) return null;
    await scoped.insert(taskExecutionReviewRounds).values({ reviewId: review.id, round: review.round, ...input.report });
    await moveReview(scoped, { reviewId: review.id, from: [REVIEWING], to: input.nextState });
    await applyReviewEffects(scoped, input.effects);
    return findReview(scoped, eq(taskExecutionReviews.id, review.id));
  });
}

export async function setReviewerSession(database: Database, reviewId: string, sessionId: string) {
  await database.update(taskExecutionReviews).set({ reviewerSessionId: sessionId, updatedAt: new Date() }).where(eq(taskExecutionReviews.id, reviewId));
}
