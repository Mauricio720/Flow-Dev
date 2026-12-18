import { eq } from "drizzle-orm";
import type { CreateExecutionReviewInput, DaoTransaction, DecideReviewInput, ExecutionReviewDao, RecordRoundInput, StartRoundInput } from "../../../../application/database/dao/executionReviewDao";
import type { Database } from "../../client";
import { taskExecutionReviews } from "../../schema";
import { decideReview } from "./executionReviewDecision";
import { listAbandonedReviewerSessionIds, listEligibleReviews, listReviewingReviews } from "./executionReviewEligibility";
import { findLatestReviewForTask, findReview, listReviewRounds } from "./executionReviewReads";
import { capturedReportOf, endedTurnWithoutReportOf, pendingReportTextOf, reportContentOf } from "./executionReviewReports";
import { createReview, recordReviewRound, setReviewerSession, startReviewRound } from "./executionReviewWrites";

export class DrizzleExecutionReviewDao implements ExecutionReviewDao {
  constructor(private readonly database: Database) {}

  create(tx: DaoTransaction, input: CreateExecutionReviewInput) {
    return createReview(tx as unknown as Database, input);
  }

  findBySession(sessionId: string) {
    return findReview(this.database, eq(taskExecutionReviews.executionSessionId, sessionId));
  }

  findLatestForTask(taskId: string) {
    return findLatestReviewForTask(this.database, taskId);
  }

  listRounds(reviewId: string) {
    return listReviewRounds(this.database, reviewId);
  }

  listEligibleForRound(hostId: string) {
    return listEligibleReviews(this.database, hostId);
  }

  listReviewing(hostId: string) {
    return listReviewingReviews(this.database, hostId);
  }

  listAbandonedReviewerSessionIds(hostId: string) {
    return listAbandonedReviewerSessionIds(this.database, hostId);
  }

  pendingReportText(sessionId: string) {
    return pendingReportTextOf(this.database, sessionId);
  }

  endedTurnWithoutReport(sessionId: string) {
    return endedTurnWithoutReportOf(this.database, sessionId);
  }

  capturedReport(taskId: string, path: string) {
    return capturedReportOf(this.database, taskId, path);
  }

  reportContent(artifactId: string, version: number) {
    return reportContentOf(this.database, artifactId, version);
  }

  startRound(input: StartRoundInput) {
    return startReviewRound(this.database, input);
  }

  recordRound(input: RecordRoundInput) {
    return recordReviewRound(this.database, input);
  }

  setReviewerSession(reviewId: string, sessionId: string) {
    return setReviewerSession(this.database, reviewId, sessionId);
  }

  decide(input: DecideReviewInput) {
    return decideReview(this.database, input);
  }
}
