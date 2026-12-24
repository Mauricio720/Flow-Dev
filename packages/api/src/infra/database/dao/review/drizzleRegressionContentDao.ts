import { and, eq } from "drizzle-orm";
import type { RegressionContentDao, RegressionContentInput } from "../../../../application/database/dao/regressionContentDao";
import type { Database } from "../../client";
import { taskReviewCycles, taskReviewRounds } from "../../schema";
import { roundReportMarkdown } from "./roundReportVersion";

export class DrizzleRegressionContentDao implements RegressionContentDao {
  constructor(private readonly database: Database) {}

  async roundReport(input: RegressionContentInput) {
    const [cycle] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.taskId, input.taskId), eq(taskReviewCycles.projectId, input.projectId), eq(taskReviewCycles.kind, "regression"))).limit(1);
    if (!cycle) return null;
    const [round] = await this.database.select({ reportPath: taskReviewRounds.reportPath, reportVersionId: taskReviewRounds.reportVersionId }).from(taskReviewRounds).where(and(eq(taskReviewRounds.cycleId, cycle.id), eq(taskReviewRounds.number, input.round))).limit(1);
    if (!round) return { markdown: null };
    return { markdown: await roundReportMarkdown(this.database, { taskId: input.taskId, path: round.reportPath, versionId: round.reportVersionId }) };
  }
}
