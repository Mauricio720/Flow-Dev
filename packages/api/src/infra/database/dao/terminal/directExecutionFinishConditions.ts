import { and, eq, isNull, sql } from "drizzle-orm";
import { taskExecutionReviews, taskTerminalMessages, taskTerminalRequests, taskTerminalSessions } from "../../schema";
import { directExecutionApprovalCondition } from "./directExecutionApprovalCondition";

const FLOW_DEV_RUNTIME = "flow_dev";
const WAITING_STATUS = "waiting";
const ROUTE_PURPOSE = "route";
const PENDING_REQUEST = "pending";
const USER_ROLE = "user";
const sessions = taskTerminalSessions;

export const noPendingRequest = sql`not exists (select 1 from ${taskTerminalRequests} where ${taskTerminalRequests.sessionId} = ${sessions.id} and ${taskTerminalRequests.status} = ${PENDING_REQUEST})`;
export const noQueuedMessage = sql`not exists (select 1 from ${taskTerminalMessages} where ${taskTerminalMessages.sessionId} = ${sessions.id} and ${taskTerminalMessages.role} = ${USER_ROLE} and ${taskTerminalMessages.deliveredAt} is null and ${taskTerminalMessages.undelivered} = false)`;

export const withoutExecutionReview = sql`not exists (select 1 from ${taskExecutionReviews} where ${taskExecutionReviews.executionSessionId} = ${sessions.id})`;

export function ownWaitingRouteSession(hostId: string) {
  return and(eq(sessions.runtime, FLOW_DEV_RUNTIME), eq(sessions.hostId, hostId), eq(sessions.status, WAITING_STATUS), eq(sessions.purpose, ROUTE_PURPOSE), isNull(sessions.endRequestedAt));
}

export function finishedTurnCondition(hostId: string) {
  return and(ownWaitingRouteSession(hostId), directExecutionApprovalCondition, noPendingRequest, noQueuedMessage);
}
