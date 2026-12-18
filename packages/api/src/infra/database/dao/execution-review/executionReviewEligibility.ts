import { and, eq, inArray, isNull, notInArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ExecutionReviewRecord } from "../../../../application/database/dao/executionReviewDao";
import { FINAL_SESSION_STATUSES } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskExecutionReviews, taskTerminalSessions } from "../../schema";
import { finishedTurnCondition } from "../terminal/directExecutionFinishConditions";
import { reviewSelect, toReviewRecord } from "./executionReviewReads";

const REVIEWING = "reviewing";
const FLOW_DEV_RUNTIME = "flow_dev";
const ROUNDABLE_STATES = ["implementing", "fixing"];
const NOT_FINAL_STATUSES = [...FINAL_SESSION_STATUSES];
const sessions = taskTerminalSessions;
const reviews = taskExecutionReviews;

export async function listEligibleReviews(database: Database, hostId: string): Promise<ExecutionReviewRecord[]> {
  const rows = await reviewSelect(database).innerJoin(sessions, eq(sessions.id, reviews.executionSessionId)).where(and(inArray(reviews.state, ROUNDABLE_STATES), finishedTurnCondition(hostId))).orderBy(reviews.createdAt);
  return rows.map(toReviewRecord);
}

export async function listReviewingReviews(database: Database, hostId: string): Promise<ExecutionReviewRecord[]> {
  const ownLiveSession = and(eq(sessions.runtime, FLOW_DEV_RUNTIME), eq(sessions.hostId, hostId), notInArray(sessions.status, NOT_FINAL_STATUSES), isNull(sessions.endRequestedAt));
  const rows = await reviewSelect(database).innerJoin(sessions, eq(sessions.id, reviews.executionSessionId)).where(and(eq(reviews.state, REVIEWING), ownLiveSession)).orderBy(reviews.createdAt);
  return rows.map(toReviewRecord);
}

const OPEN_REVIEW_STATES = ["implementing", "reviewing", "fixing", "blocked"];
const FINAL_STATUSES = [...FINAL_SESSION_STATUSES];

export async function listAbandonedReviewerSessionIds(database: Database, hostId: string): Promise<string[]> {
  const execution = alias(taskTerminalSessions, "execution_session");
  const reviewer = alias(taskTerminalSessions, "reviewer_session");
  const rows = await database.select({ id: reviewer.id }).from(reviews).innerJoin(execution, eq(execution.id, reviews.executionSessionId)).innerJoin(reviewer, eq(reviewer.id, reviews.reviewerSessionId)).where(and(inArray(reviews.state, OPEN_REVIEW_STATES), inArray(execution.status, FINAL_STATUSES), eq(reviewer.runtime, FLOW_DEV_RUNTIME), eq(reviewer.hostId, hostId), notInArray(reviewer.status, FINAL_STATUSES), isNull(reviewer.endRequestedAt)));
  return rows.map((row) => row.id);
}
