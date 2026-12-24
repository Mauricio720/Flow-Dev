import type { TerminalEventKind } from "../../terminal/terminalEventKind";

export type SessionEventMark = { sessionId: string; kind: TerminalEventKind; at: Date };
export type SessionReplyMark = { sessionId: string; at: Date };
export type SessionNoteMark = { sessionId: string; content: string; at: Date };
export type SessionRequestSpan = { sessionId: string; status: string; createdAt: Date; answeredAt: Date | null };
export type SessionActivity = { events: SessionEventMark[]; replies: SessionReplyMark[]; notes: SessionNoteMark[]; requests: SessionRequestSpan[] };
export type PlanningRun = { state: string; attempts: number; startedAt: Date; lastActivityAt: Date; leaseUntil: Date | null };

export interface WorkTimeDao {
  activityOf(taskId: string): Promise<SessionActivity>;
  planningRuns(taskId: string): Promise<PlanningRun[]>;
}
