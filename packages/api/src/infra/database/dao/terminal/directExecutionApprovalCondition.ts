import { sql } from "drizzle-orm";
import { taskAcceptanceCriteria, taskTerminalEvents, taskTerminalSessions } from "../../schema";

const APPROVED_CRITERIA = "approved";
const TURN_ENDED_EVENT = "waiting";
const sessions = taskTerminalSessions;
const criteria = taskAcceptanceCriteria;
const lastTurnEndedAt = sql`(select max(${taskTerminalEvents.occurredAt}) from ${taskTerminalEvents} where ${taskTerminalEvents.sessionId} = ${sessions.id} and ${taskTerminalEvents.kind} = ${TURN_ENDED_EVENT})`;

export const directExecutionApprovalCondition = sql`exists (select 1 from ${criteria} where ${criteria.taskId} = ${sessions.taskId} and ${criteria.planningDecisionId} = ${sessions.planningDecisionId} and ${criteria.status} = ${APPROVED_CRITERIA} and ${criteria.decidedAt} < ${lastTurnEndedAt})`;
