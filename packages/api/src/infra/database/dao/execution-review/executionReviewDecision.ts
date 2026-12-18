import { and, eq } from "drizzle-orm";
import type { DecideReviewInput, DecideReviewOutcome } from "../../../../application/database/dao/executionReviewDao";
import type { Database } from "../../client";
import { taskExecutionReviews } from "../../schema";
import { applyReviewEffects } from "./executionReviewEffects";
import { findReview } from "./executionReviewReads";

const BLOCKED = "blocked";
const ACCEPTED = "accepted";
const FIXING = "fixing";

async function updateBlocked(database: Database, input: DecideReviewInput) {
  const accepted = input.decision === "accept";
  const changes = { state: accepted ? ACCEPTED : FIXING, decidedByUserId: input.actorId, decidedAt: input.effects.at, decisionRequestKey: input.requestKey, guidance: accepted ? null : input.guidance, updatedAt: input.effects.at };
  const [row] = await database.update(taskExecutionReviews).set(changes).where(and(eq(taskExecutionReviews.id, input.reviewId), eq(taskExecutionReviews.state, BLOCKED))).returning({ id: taskExecutionReviews.id });
  return row ?? null;
}

async function existingOutcome(database: Database, input: DecideReviewInput): Promise<DecideReviewOutcome> {
  const record = await findReview(database, eq(taskExecutionReviews.id, input.reviewId));
  if (!record) return { outcome: "not_found", record: null };
  return { outcome: record.decisionRequestKey === input.requestKey ? "replayed" : "already_decided", record };
}

export async function decideReview(database: Database, input: DecideReviewInput): Promise<DecideReviewOutcome> {
  return database.transaction(async (tx) => {
    const scoped = tx as unknown as Database;
    if (!await updateBlocked(scoped, input)) return existingOutcome(scoped, input);
    await applyReviewEffects(scoped, input.effects);
    return { outcome: "decided", record: await findReview(scoped, eq(taskExecutionReviews.id, input.reviewId)) };
  });
}
