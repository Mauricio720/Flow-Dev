import { and, eq, isNull, sql } from "drizzle-orm";
import type { DirectExecutionFinishDao } from "../../../../application/database/dao/directExecutionFinishDao";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskTerminalEvents, taskTerminalMessages, taskTerminalRequests, taskTerminalSessions } from "../../schema";

const FLOW_DEV_RUNTIME = "flow_dev";
const WAITING_STATUS = "waiting";
const ROUTE_PURPOSE = "route";
const APPROVED_CRITERIA = "approved";
const TURN_ENDED_EVENT = "waiting";
const PENDING_REQUEST = "pending";
const USER_ROLE = "user";
const sessions = taskTerminalSessions;
const criteria = taskAcceptanceCriteria;

const lastTurnEndedAt = sql`(select max(${taskTerminalEvents.occurredAt}) from ${taskTerminalEvents} where ${taskTerminalEvents.sessionId} = ${sessions.id} and ${taskTerminalEvents.kind} = ${TURN_ENDED_EVENT})`;
const turnEndedAfterApproval = sql`exists (select 1 from ${criteria} where ${criteria.taskId} = ${sessions.taskId} and ${criteria.planningDecisionId} = ${sessions.planningDecisionId} and ${criteria.status} = ${APPROVED_CRITERIA} and ${criteria.decidedAt} < ${lastTurnEndedAt})`;
const noPendingRequest = sql`not exists (select 1 from ${taskTerminalRequests} where ${taskTerminalRequests.sessionId} = ${sessions.id} and ${taskTerminalRequests.status} = ${PENDING_REQUEST})`;
const noQueuedMessage = sql`not exists (select 1 from ${taskTerminalMessages} where ${taskTerminalMessages.sessionId} = ${sessions.id} and ${taskTerminalMessages.role} = ${USER_ROLE} and ${taskTerminalMessages.deliveredAt} is null and ${taskTerminalMessages.undelivered} = false)`;

export class DrizzleDirectExecutionFinishDao implements DirectExecutionFinishDao {
  constructor(private readonly database: Database) {}

  async finishedSessionIds(hostId: string) {
    const ownWaitingRouteSession = and(eq(sessions.runtime, FLOW_DEV_RUNTIME), eq(sessions.hostId, hostId), eq(sessions.status, WAITING_STATUS), eq(sessions.purpose, ROUTE_PURPOSE), isNull(sessions.endRequestedAt));
    const rows = await this.database.select({ id: sessions.id }).from(sessions).where(and(ownWaitingRouteSession, turnEndedAfterApproval, noPendingRequest, noQueuedMessage));
    return rows.map((row) => row.id);
  }
}
