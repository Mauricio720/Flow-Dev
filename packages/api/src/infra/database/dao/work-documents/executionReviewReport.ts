import { and, eq } from "drizzle-orm";
import type { DocumentKey, ReportText } from "../../../../application/database/dao/workDocumentDao";
import type { Database } from "../../client";
import { taskArtifacts, taskArtifactVersions, taskExecutionReviewRounds, taskExecutionReviews } from "../../schema";

const REVIEW_KIND = "review";

export async function executionReviewReport(database: Database, { taskId, id }: DocumentKey): Promise<ReportText | null> {
  const reportVersion = and(eq(taskArtifactVersions.artifactId, taskExecutionReviewRounds.reportArtifactId), eq(taskArtifactVersions.version, taskExecutionReviewRounds.reportVersion));
  const [row] = await database.select({ path: taskArtifacts.relativePath, content: taskArtifactVersions.content }).from(taskExecutionReviewRounds).innerJoin(taskExecutionReviews, eq(taskExecutionReviews.id, taskExecutionReviewRounds.reviewId)).innerJoin(taskArtifactVersions, reportVersion).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(and(eq(taskArtifactVersions.id, id), eq(taskExecutionReviews.taskId, taskId))).limit(1);
  return row ? { kind: REVIEW_KIND, ...row } : null;
}
