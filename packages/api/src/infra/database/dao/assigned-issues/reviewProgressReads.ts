import { and, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ReviewProgress } from "../../../../application/services/assigned-issues/workProgressContracts";
import type { SessionAgent } from "../../../../application/terminal/sessionAgentCatalog";
import type { Database } from "../../client";
import { taskReviewCycles, taskTerminalSessions } from "../../schema";
import { roleFor } from "../review/drizzleReviewCycleView";

const OPEN_STATES = ["reviewing", "executing", "caveats", "failed"];
const reviewSession = alias(taskTerminalSessions, "active_review_session");
const executeSession = alias(taskTerminalSessions, "active_execute_session");

export async function readReviewProgress(database: Database, taskIds: string[]) {
  const rows = await database.select({ taskId: taskReviewCycles.taskId, state: taskReviewCycles.state, round: taskReviewCycles.round, stepRole: taskReviewCycles.stepRole, reviewerAgent: taskReviewCycles.reviewerAgent, executorAgent: taskReviewCycles.executorAgent, reviewStatus: reviewSession.status, executeStatus: executeSession.status }).from(taskReviewCycles).leftJoin(reviewSession, eq(reviewSession.id, taskReviewCycles.reviewSessionId)).leftJoin(executeSession, eq(executeSession.id, taskReviewCycles.executeSessionId)).where(and(inArray(taskReviewCycles.taskId, taskIds), eq(taskReviewCycles.kind, "review"), inArray(taskReviewCycles.state, OPEN_STATES)));
  return new Map(rows.map((row) => {
    const role = roleFor(row.state, row.stepRole);
    const status = role === "review" ? row.reviewStatus : row.executeStatus;
    const progress: ReviewProgress = { round: row.round, state: row.state as ReviewProgress["state"], reviewer: row.reviewerAgent as SessionAgent, executor: row.executorAgent as SessionAgent, needsAnswer: status === "asking" };
    return [row.taskId, progress];
  }));
}
