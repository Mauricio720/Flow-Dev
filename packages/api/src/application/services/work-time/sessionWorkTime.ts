import type { SessionActivity } from "../../database/dao/workTimeDao";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import { sessionMarks, type SessionMark } from "./sessionMarks";
import { durationWithout, type TimeSpan } from "./timeSpans";

const RUNNING: TerminalSessionStatus = "running";
const ASKING: TerminalSessionStatus = "asking";
const PENDING_STATUS = "pending";

type Clock = { spans: TimeSpan[]; openedAt: number | null; lastActivityAt: number; interrupted: boolean };
type Input = { status: TerminalSessionStatus; activity: SessionActivity; now: Date };

export function sessionWorkTime({ status, activity, now }: Input) {
  const clock: Clock = { spans: [], openedAt: null, lastActivityAt: 0, interrupted: false };
  for (const mark of sessionMarks(activity)) advance(clock, mark);
  const live = status === RUNNING || status === ASKING;
  close(clock, live ? now.getTime() : clock.lastActivityAt);
  return { ms: durationWithout(clock.spans, waitingSpans(activity, now)), working: status === RUNNING };
}

function advance(clock: Clock, mark: SessionMark) {
  if (mark.kind === "interruption") {
    close(clock, clock.lastActivityAt);
    clock.interrupted = true;
    return;
  }
  clock.lastActivityAt = mark.at;
  if (mark.kind === "stop") close(clock, mark.at);
  if (mark.kind === "turn") clock.interrupted = false;
  const opens = mark.kind === "turn" || (mark.kind === "work" && !clock.interrupted);
  if (opens) clock.openedAt ??= mark.at;
}

function close(clock: Clock, end: number) {
  if (clock.openedAt !== null) clock.spans.push({ start: clock.openedAt, end: Math.max(clock.openedAt, end) });
  clock.openedAt = null;
}

function waitingSpans(activity: SessionActivity, now: Date): TimeSpan[] {
  return activity.requests.map((request) => {
    const openEnd = request.status === PENDING_STATUS ? now : request.createdAt;
    return { start: request.createdAt.getTime(), end: (request.answeredAt ?? openEnd).getTime() };
  });
}
