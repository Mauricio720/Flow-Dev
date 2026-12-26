import { and, eq } from "drizzle-orm";
import type { Database } from "../../client";
import { taskReviewCycles } from "../../schema/tasks/reviewCycles";

const APPROVED_STATE = "approved";
const CAVEATS_STATE = "caveats";
const FAILED_STATE = "failed";

export class ReviewCycleRelevanceReads {
  constructor(private readonly database: Database) {}

  approved(cycleId: unknown) {
    return this.cycleIs({ cycleId, state: APPROVED_STATE });
  }

  failed(cycleId: unknown) {
    return this.cycleIs({ cycleId, state: FAILED_STATE });
  }

  caveats(cycleId: unknown, round: unknown) {
    return typeof round === "number" ? this.cycleIs({ cycleId, state: CAVEATS_STATE, round }) : Promise.resolve(false);
  }

  private async cycleIs(input: { cycleId: unknown; state: string; round?: number }) {
    if (typeof input.cycleId !== "string") return false;
    const sameRound = input.round === undefined ? undefined : eq(taskReviewCycles.round, input.round);
    const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.state, input.state), sameRound)).limit(1);
    return Boolean(row);
  }
}
