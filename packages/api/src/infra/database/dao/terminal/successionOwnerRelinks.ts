import { eq } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import type { Database } from "../../client";
import { taskExecutionReviews, taskManualTestGuides, taskMapProposalRuns, taskPublications, taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskReviewRounds, taskSessionPlanRuns } from "../../schema";

export type SessionHandover = { oldSessionId: string; successorId: string };

type Pointer = { table: Parameters<Database["update"]>[0]; column: PgColumn; key: string };

const POINTERS: Pointer[] = [
  { table: taskSessionPlanRuns, column: taskSessionPlanRuns.currentSessionId, key: "currentSessionId" },
  { table: taskReviewCycles, column: taskReviewCycles.reviewSessionId, key: "reviewSessionId" },
  { table: taskReviewCycles, column: taskReviewCycles.executeSessionId, key: "executeSessionId" },
  { table: taskReviewRounds, column: taskReviewRounds.reviewSessionId, key: "reviewSessionId" },
  { table: taskReviewRounds, column: taskReviewRounds.executeSessionId, key: "executeSessionId" },
  { table: taskReviewFixBatches, column: taskReviewFixBatches.sessionId, key: "sessionId" },
  { table: taskReviewFixLabels, column: taskReviewFixLabels.sessionId, key: "sessionId" },
  { table: taskPublications, column: taskPublications.sessionId, key: "sessionId" },
  { table: taskManualTestGuides, column: taskManualTestGuides.sessionId, key: "sessionId" },
  { table: taskMapProposalRuns, column: taskMapProposalRuns.sessionId, key: "sessionId" },
  { table: taskExecutionReviews, column: taskExecutionReviews.executionSessionId, key: "executionSessionId" },
  { table: taskExecutionReviews, column: taskExecutionReviews.reviewerSessionId, key: "reviewerSessionId" },
];

export async function relinkSessionOwners(database: Database, handover: SessionHandover) {
  for (const pointer of POINTERS) {
    await database.update(pointer.table).set({ [pointer.key]: handover.successorId }).where(eq(pointer.column, handover.oldSessionId));
  }
}
