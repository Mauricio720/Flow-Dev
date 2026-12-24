import { and, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { ManualTestTriggerDao } from "../../../application/database/dao/manualTestTriggerDao";
import type { Database } from "../client";
import { taskExecutionReviews, taskReviewCycles, taskRouteSwitches, taskTerminalEvents, taskTerminalSessions, taskManualTestTriggerCutoff, taskMachines } from "../schema";
import { directExecutionApprovalCondition } from "./terminal/directExecutionApprovalCondition";

const SESSIONS = taskTerminalSessions;
const CYCLES = taskReviewCycles;
const SETTLED_STATES = ["ended", "interrupted"];
const FINAL_CYCLE_STATES = ["approved", "caveats", "accepted", "failed", "stopped"];
const TURN_FINISHED = "waiting";
const FLOW_DEV_RUNTIME = "flow_dev";
const PLAN_ITEM_PURPOSE = "plan_item";
const FIRST_SETTLED_TURN_AT = sql<Date>`(select min(${taskTerminalEvents.occurredAt}) from ${taskTerminalEvents} where ${taskTerminalEvents.sessionId} = ${SESSIONS.id} and ${taskTerminalEvents.kind} = ${TURN_FINISHED})`;
const settledTurn = sql`exists (select 1 from ${taskTerminalEvents} where ${taskTerminalEvents.sessionId} = ${SESSIONS.id} and ${taskTerminalEvents.kind} = ${TURN_FINISHED})`;
const settledAt = sql<Date>`coalesce(least(${SESSIONS.endedAt}, ${FIRST_SETTLED_TURN_AT}), ${SESSIONS.endedAt}, ${FIRST_SETTLED_TURN_AT}, ${SESSIONS.lastSignalAt})`;
const sessionSettled = or(inArray(SESSIONS.status, SETTLED_STATES), and(eq(SESSIONS.status, "waiting"), settledTurn));
const planItemSettled = and(eq(SESSIONS.purpose, PLAN_ITEM_PURPOSE), sessionSettled);
const DIRECT_EXECUTION_ROUTE = "direct_execution";
const ROUTE_PURPOSE = "route";
const ENDED_STATUS = "ended";
const FINISHED_EXECUTION_REVIEW_STATES = ["approved", "accepted"];
const hasExecutionReview = sql`exists (select 1 from ${taskExecutionReviews} where ${taskExecutionReviews.executionSessionId} = ${SESSIONS.id})`;
const executionReviewFinished = sql`exists (select 1 from ${taskExecutionReviews} where ${taskExecutionReviews.executionSessionId} = ${SESSIONS.id} and ${inArray(taskExecutionReviews.state, FINISHED_EXECUTION_REVIEW_STATES)})`;
const endedWithoutReview = and(eq(SESSIONS.status, ENDED_STATUS), sql`not ${hasExecutionReview}`);
const CONFIRMED_SWITCH_STATUS = "confirmed";
const confirmedSwitchToDirect = sql`exists (select 1 from ${taskRouteSwitches} where ${taskRouteSwitches.sessionId} = ${SESSIONS.id} and ${taskRouteSwitches.status} = ${CONFIRMED_SWITCH_STATUS} and ${taskRouteSwitches.toRoute} = ${DIRECT_EXECUTION_ROUTE})`;
const runsDirectExecution = or(eq(SESSIONS.route, DIRECT_EXECUTION_ROUTE), confirmedSwitchToDirect);
const effectiveRoute = sql<string>`case when ${confirmedSwitchToDirect} then ${DIRECT_EXECUTION_ROUTE} else ${SESSIONS.route} end`;
const directExecutionFinished = and(eq(SESSIONS.purpose, ROUTE_PURPOSE), runsDirectExecution, or(endedWithoutReview, executionReviewFinished), directExecutionApprovalCondition);

function ownedBy(taskId: typeof SESSIONS.taskId | typeof CYCLES.taskId, hostId: string) {
  return and(eq(taskMachines.taskId, taskId), eq(taskMachines.hostId, hostId));
}

export class DrizzleManualTestTriggerDao implements ManualTestTriggerDao {
  constructor(private readonly database: Database) {}

  async settledSessions(hostId: string) {
    const [cutoff] = await this.database.select({ at: taskManualTestTriggerCutoff.cutoffAt }).from(taskManualTestTriggerCutoff).where(eq(taskManualTestTriggerCutoff.id, 1));
    if (!cutoff) return [];
    const rows = await this.database.select({ taskId: SESSIONS.taskId, projectId: SESSIONS.projectId, sessionId: SESSIONS.id, purpose: SESSIONS.purpose, route: effectiveRoute, agent: SESSIONS.agent, model: SESSIONS.model, effort: SESSIONS.effort, settledAt }).from(SESSIONS).innerJoin(taskMachines, ownedBy(SESSIONS.taskId, hostId)).where(and(eq(SESSIONS.hostId, hostId), eq(SESSIONS.runtime, FLOW_DEV_RUNTIME), sql`${settledAt} > ${cutoff.at.toISOString()}::timestamptz`, or(planItemSettled, directExecutionFinished))).orderBy(desc(settledAt));
    return rows.map((row) => ({ ...row, settledAt: new Date(String(row.settledAt)) }));
  }

  async settledCycles(hostId: string) {
    const rows = await this.database.select({ taskId: CYCLES.taskId, projectId: CYCLES.projectId, sessionId: SESSIONS.id, cycleId: CYCLES.id, kind: CYCLES.kind, settledAt }).from(CYCLES).innerJoin(SESSIONS, and(eq(SESSIONS.reviewCycleId, CYCLES.id), eq(SESSIONS.id, CYCLES.executeSessionId))).innerJoin(taskMachines, ownedBy(CYCLES.taskId, hostId)).where(and(eq(CYCLES.hostId, hostId), eq(SESSIONS.hostId, hostId), inArray(CYCLES.state, FINAL_CYCLE_STATES), isNotNull(CYCLES.endedAt), or(and(eq(CYCLES.kind, "review"), eq(SESSIONS.purpose, "review_execute")), and(eq(CYCLES.kind, "qa"), eq(SESSIONS.purpose, "qa_execute"))), inArray(SESSIONS.status, SETTLED_STATES))).orderBy(desc(settledAt));
    return rows.map((row) => ({ ...row, kind: row.kind as "review" | "qa", settledAt: new Date(String(row.settledAt)) }));
  }
}
