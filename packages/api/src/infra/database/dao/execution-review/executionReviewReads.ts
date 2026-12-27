import { and, desc, eq, getTableColumns, ne, type SQL } from "drizzle-orm";
import type { ExecutionReviewRecord, ExecutionReviewRoundRecord, ExecutionReviewState, ExecutionReviewVerdict } from "../../../../application/database/dao/executionReviewDao";
import type { Database } from "../../client";
import { taskArtifacts, taskArtifactVersions, taskExecutionReviewRounds, taskExecutionReviews, taskTerminalSessions, users } from "../../schema";

const ROUTE_PURPOSE = "route";
const LAUNCH_FAILED_STATUS = "launch_failed";
type ReviewRow = { review: typeof taskExecutionReviews.$inferSelect; name: string | null; displayName: string | null };

export function toReviewRecord({ review, name, displayName }: ReviewRow): ExecutionReviewRecord {
  const reviewer = review.reviewerMode === "other" ? { mode: "other" as const, agent: review.reviewerAgent as string, model: review.reviewerModel as string, effort: review.reviewerEffort } : { mode: "same" as const };
  return { id: review.id, taskId: review.taskId, executionSessionId: review.executionSessionId, reviewer, reviewerSessionId: review.reviewerSessionId, state: review.state as ExecutionReviewState, round: review.round, decidedByUserId: review.decidedByUserId, decidedByName: displayName ?? name, decidedAt: review.decidedAt, decisionRequestKey: review.decisionRequestKey, guidance: review.guidance, createdAt: review.createdAt, updatedAt: review.updatedAt };
}

export function reviewSelect(database: Database) {
  return database.select({ review: taskExecutionReviews, name: users.name, displayName: users.displayName }).from(taskExecutionReviews).leftJoin(users, eq(users.id, taskExecutionReviews.decidedByUserId));
}

export async function findReview(database: Database, filter: SQL | undefined) {
  const [row] = await reviewSelect(database).where(filter).limit(1);
  return row ? toReviewRecord(row) : null;
}

export async function findLatestReviewForTask(database: Database, taskId: string) {
  const [latest] = await database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.taskId, taskId), eq(taskTerminalSessions.purpose, ROUTE_PURPOSE), ne(taskTerminalSessions.status, LAUNCH_FAILED_STATUS))).orderBy(desc(taskTerminalSessions.openedAt), desc(taskTerminalSessions.id)).limit(1);
  if (!latest) return null;
  return findReview(database, eq(taskExecutionReviews.executionSessionId, latest.id));
}

export async function listReviewRounds(database: Database, reviewId: string): Promise<ExecutionReviewRoundRecord[]> {
  const rounds = taskExecutionReviewRounds;
  const reportVersion = and(eq(taskArtifactVersions.artifactId, rounds.reportArtifactId), eq(taskArtifactVersions.version, rounds.reportVersion));
  const rows = await database.select({ ...getTableColumns(rounds), reportVersionId: taskArtifactVersions.id, reportPath: taskArtifacts.relativePath }).from(rounds).innerJoin(taskArtifacts, eq(taskArtifacts.id, rounds.reportArtifactId)).leftJoin(taskArtifactVersions, reportVersion).where(eq(taskExecutionReviewRounds.reviewId, reviewId)).orderBy(taskExecutionReviewRounds.round);
  return rows.map((row) => ({ ...row, verdict: row.verdict as ExecutionReviewVerdict }));
}
