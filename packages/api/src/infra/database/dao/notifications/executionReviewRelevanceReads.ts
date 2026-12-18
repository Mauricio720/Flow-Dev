import { and, eq } from "drizzle-orm";
import type { Database } from "../../client";
import { taskExecutionReviews } from "../../schema";

const APPROVED_STATE = "approved";
const BLOCKED_STATE = "blocked";

export class ExecutionReviewRelevanceReads {
  constructor(private readonly database: Database) {}

  approved(reviewId: unknown) {
    return this.reviewIs({ reviewId, state: APPROVED_STATE });
  }

  blocked(reviewId: unknown, round: unknown) {
    return typeof round === "number" ? this.reviewIs({ reviewId, state: BLOCKED_STATE, round }) : Promise.resolve(false);
  }

  private async reviewIs(input: { reviewId: unknown; state: string; round?: number }) {
    if (typeof input.reviewId !== "string") return false;
    const sameRound = input.round === undefined ? undefined : eq(taskExecutionReviews.round, input.round);
    const [row] = await this.database.select({ id: taskExecutionReviews.id }).from(taskExecutionReviews).where(and(eq(taskExecutionReviews.id, input.reviewId), eq(taskExecutionReviews.state, input.state), sameRound)).limit(1);
    return Boolean(row);
  }
}
