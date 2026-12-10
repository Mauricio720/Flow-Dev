import type { TaskDetail } from "./contract";
import type { ExecutionEvent, ExecutionSession, TerminalSessionStatus } from "./executionContract";
import { EVENT_LABEL, READER_WAITING_LABEL, SESSION_STATUS_LABEL, UNCONFIRMED_MESSAGE } from "./executionCopy";
import { FLOW_DEV_UNCONFIRMED_MESSAGE } from "./sessionCopy";
import type { StageTabState } from "./stageTabs";
import type { TimelineState } from "./planningModel";

export type { ExecutionSession } from "./executionContract";

const FINAL_STATUSES: readonly TerminalSessionStatus[] = ["ended", "launch_failed"];
const TAB_STATE: Record<TerminalSessionStatus, StageTabState> = { opening: "current", running: "current", waiting: "yours", asking: "yours", interrupted: "yours", unconfirmed: "failed", ended: "done", launch_failed: "failed" };
const TIMELINE_STATE: Record<TerminalSessionStatus, TimelineState> = { opening: "current", running: "current", waiting: "current", asking: "current", interrupted: "current", unconfirmed: "failed", ended: "done", launch_failed: "failed" };

export function presentedStatus({ purpose, status }: ExecutionSession): TerminalSessionStatus {
  return purpose === "manual_test" && status === "waiting" ? "running" : status;
}

export function latestSession(detail: TaskDetail): ExecutionSession | null {
  return detail.execution.sessions[0] ?? null;
}

export function isFinalSession(session: ExecutionSession): boolean {
  return FINAL_STATUSES.includes(session.status);
}

export function hasActiveSession(detail: TaskDetail): boolean {
  return detail.execution.sessions.some((session) => !isFinalSession(session));
}

export function executionTabState(session: ExecutionSession): StageTabState {
  return TAB_STATE[presentedStatus(session)];
}

export function executionTimelineState(session: ExecutionSession): TimelineState {
  return TIMELINE_STATE[presentedStatus(session)];
}

const READER_WAITING_STATUSES: readonly TerminalSessionStatus[] = ["waiting", "asking"];

export function awaitsOperatorAnswer(session: ExecutionSession): boolean {
  return READER_WAITING_STATUSES.includes(presentedStatus(session));
}

export function sessionStatusLabel(session: ExecutionSession, options: { reader: boolean }): string {
  if (session.status === "unconfirmed") return session.runtime === "flow_dev" ? FLOW_DEV_UNCONFIRMED_MESSAGE : UNCONFIRMED_MESSAGE;
  return sessionShortLabel(session, options);
}

export function sessionShortLabel(session: ExecutionSession, options: { reader: boolean }): string {
  if (awaitsOperatorAnswer(session) && options.reader) return READER_WAITING_LABEL;
  return SESSION_STATUS_LABEL[presentedStatus(session)];
}

export function eventLabel(event: ExecutionEvent, options: { reader: boolean } = { reader: false }): string {
  if (event.kind === "waiting" && options.reader) return READER_WAITING_LABEL;
  return EVENT_LABEL[event.kind](event.summary);
}
