import { and, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ReviewProgress } from "../../../../application/services/assigned-issues/workProgressContracts";
import type { SessionAgent } from "../../../../application/terminal/sessionAgentCatalog";
import type { Database } from "../../client";
import { taskReviewCycles, taskReviewFixBatches, taskReviewFixLabels, taskTerminalSessions } from "../../schema";
import { roleFor } from "../review/drizzleReviewCycleView";

const OPEN_STATES = ["reviewing", "executing", "caveats", "failed"];
const RUNNING_BATCH_STATE = "running";
const reviewSession = alias(taskTerminalSessions, "active_review_session");
const executeSession = alias(taskTerminalSessions, "active_execute_session");
const runningBatch = alias(taskReviewFixBatches, "running_fix_batch");
const batchLabel = alias(taskReviewFixLabels, "running_fix_label");

function readOpenCycles(database: Database, taskIds: string[]) {
  return database.select({ taskId: taskReviewCycles.taskId, state: taskReviewCycles.state, round: taskReviewCycles.round, stepRole: taskReviewCycles.stepRole, reviewerAgent: taskReviewCycles.reviewerAgent, executorAgent: taskReviewCycles.executorAgent, batchAgent: batchLabel.agent, reviewStatus: reviewSession.status, executeStatus: executeSession.status })
    .from(taskReviewCycles)
    .leftJoin(reviewSession, eq(reviewSession.id, taskReviewCycles.reviewSessionId))
    .leftJoin(executeSession, eq(executeSession.id, taskReviewCycles.executeSessionId))
    .leftJoin(runningBatch, and(eq(runningBatch.cycleId, taskReviewCycles.id), eq(runningBatch.state, RUNNING_BATCH_STATE)))
    .leftJoin(batchLabel, and(eq(batchLabel.cycleId, taskReviewCycles.id), eq(batchLabel.label, runningBatch.label), eq(batchLabel.chosen, true)))
    .where(and(inArray(taskReviewCycles.taskId, taskIds), eq(taskReviewCycles.kind, "review"), inArray(taskReviewCycles.state, OPEN_STATES)));
}

export async function readReviewProgress(database: Database, taskIds: string[]) {
  const rows = await readOpenCycles(database, taskIds);
  return new Map(rows.map((row) => {
    const role = roleFor(row.state, row.stepRole);
    const status = role === "review" ? row.reviewStatus : row.executeStatus;
    const executor = (row.batchAgent ?? row.executorAgent) as SessionAgent;
    const progress: ReviewProgress = { round: row.round, state: row.state as ReviewProgress["state"], reviewer: row.reviewerAgent as SessionAgent, executor, needsAnswer: status === "asking" };
    return [row.taskId, progress];
  }));
}
