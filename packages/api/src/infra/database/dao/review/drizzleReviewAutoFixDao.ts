import { and, count, eq, isNull, sql } from "drizzle-orm";
import type { ReviewAutoFixDao } from "../../../../application/database/dao/reviewAutoFixDao";
import type { Database } from "../../client";
import { taskReviewCycles, taskReviewRounds } from "../../schema";

const CAVEATS_VERDICT = "caveats";
const CAVEATS_STATE = "caveats";
const FIX_ACTION = "fix";

export class DrizzleReviewAutoFixDao implements ReviewAutoFixDao {
  constructor(private readonly database: Database) {}

  async caveatRounds(cycleId: string) {
    const [row] = await this.database.select({ total: count() }).from(taskReviewRounds).where(and(eq(taskReviewRounds.cycleId, cycleId), eq(taskReviewRounds.verdict, CAVEATS_VERDICT)));
    return row?.total ?? 0;
  }

  async requestFix(input: { cycleId: string; revision: number; by: string; at: Date }) {
    const filter = and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.revision, input.revision), eq(taskReviewCycles.state, CAVEATS_STATE), isNull(taskReviewCycles.pendingAction));
    const rows = await this.database.update(taskReviewCycles).set({ pendingAction: FIX_ACTION, pendingBy: input.by, pendingAt: input.at, revision: sql`${taskReviewCycles.revision} + 1`, updatedAt: input.at }).where(filter).returning({ id: taskReviewCycles.id });
    return rows.length > 0;
  }
}
