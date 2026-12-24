import { and, asc, eq } from "drizzle-orm";
import type { PlanningRun, SessionActivity, WorkTimeDao } from "../../../../application/database/dao/workTimeDao";
import type { TerminalEventKind } from "../../../../application/terminal/terminalEventKind";
import type { Database } from "../../client";
import { taskOperations, taskTerminalEvents, taskTerminalMessages, taskTerminalRequests, taskTerminalSessions } from "../../schema";
import { planningStartedAt } from "../tasks/planningWorkedTime";

const ASSISTANT_ROLE = "assistant";
const SYSTEM_ROLE = "system";
const PLAN_KIND = "plan";
const SUCCEEDED_STATE = "succeeded";

export class DrizzleWorkTimeDao implements WorkTimeDao {
  constructor(private readonly database: Database) {}

  async activityOf(taskId: string): Promise<SessionActivity> {
    const [events, replies, notes, requests] = await Promise.all([this.events(taskId), this.replies(taskId), this.notes(taskId), this.requests(taskId)]);
    return { events, replies, notes, requests };
  }

  async planningRuns(taskId: string): Promise<PlanningRun[]> {
    const rows = await this.database.select().from(taskOperations).where(and(eq(taskOperations.taskId, taskId), eq(taskOperations.kind, PLAN_KIND)));
    return rows.map(planningRun);
  }

  private async events(taskId: string) {
    const rows = await this.database.select({ sessionId: taskTerminalEvents.sessionId, kind: taskTerminalEvents.kind, at: taskTerminalEvents.occurredAt }).from(taskTerminalEvents).innerJoin(taskTerminalSessions, eq(taskTerminalSessions.id, taskTerminalEvents.sessionId)).where(eq(taskTerminalSessions.taskId, taskId)).orderBy(asc(taskTerminalEvents.occurredAt));
    return rows.map((row) => ({ ...row, kind: row.kind as TerminalEventKind }));
  }

  private replies(taskId: string) {
    return this.database.select({ sessionId: taskTerminalMessages.sessionId, at: taskTerminalMessages.occurredAt }).from(taskTerminalMessages).innerJoin(taskTerminalSessions, eq(taskTerminalSessions.id, taskTerminalMessages.sessionId)).where(and(eq(taskTerminalSessions.taskId, taskId), eq(taskTerminalMessages.role, ASSISTANT_ROLE)));
  }

  private notes(taskId: string) {
    return this.database.select({ sessionId: taskTerminalMessages.sessionId, content: taskTerminalMessages.content, at: taskTerminalMessages.occurredAt }).from(taskTerminalMessages).innerJoin(taskTerminalSessions, eq(taskTerminalSessions.id, taskTerminalMessages.sessionId)).where(and(eq(taskTerminalSessions.taskId, taskId), eq(taskTerminalMessages.role, SYSTEM_ROLE)));
  }

  private requests(taskId: string) {
    return this.database.select({ sessionId: taskTerminalRequests.sessionId, status: taskTerminalRequests.status, createdAt: taskTerminalRequests.createdAt, answeredAt: taskTerminalRequests.answeredAt }).from(taskTerminalRequests).innerJoin(taskTerminalSessions, eq(taskTerminalSessions.id, taskTerminalRequests.sessionId)).where(eq(taskTerminalSessions.taskId, taskId));
  }
}

function planningRun(operation: typeof taskOperations.$inferSelect): PlanningRun {
  const { state, attempts, leaseUntil, heartbeatAt, updatedAt } = operation;
  const startedAt = planningStartedAt(operation);
  return { state, attempts, leaseUntil, startedAt, lastActivityAt: state === SUCCEEDED_STATE ? updatedAt : heartbeatAt ?? startedAt };
}
