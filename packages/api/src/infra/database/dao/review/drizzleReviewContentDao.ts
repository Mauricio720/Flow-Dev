import { and, eq } from "drizzle-orm";
import type { ReviewContentDao, ReviewContentInput } from "../../../../application/database/dao/reviewContentDao";
import type { Database } from "../../client";
import { taskReviewCycles, taskReviewRounds } from "../../schema";
import { roundReportMarkdown, roundReportTooLarge } from "./roundReportVersion";

const REVIEW_CYCLE_KIND = "review";

export class DrizzleReviewContentDao implements ReviewContentDao {
  constructor(private readonly database: Database) {}

  async roundContent(input: ReviewContentInput) {
    const [round] = await this.database.select({ reportPath: taskReviewRounds.reportPath, versionId: taskReviewRounds.reportVersionId }).from(taskReviewRounds).innerJoin(taskReviewCycles, eq(taskReviewCycles.id, taskReviewRounds.cycleId)).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.taskId, input.taskId), eq(taskReviewCycles.projectId, input.projectId), eq(taskReviewCycles.kind, REVIEW_CYCLE_KIND), eq(taskReviewRounds.number, input.round))).limit(1);
    if (!round) return null;
    const report = { taskId: input.taskId, path: round.reportPath, versionId: round.versionId };
    return { reportPath: round.reportPath, markdown: await roundReportMarkdown(this.database, report), tooLarge: await roundReportTooLarge(this.database, report) };
  }
}
