import type { SessionActivity } from "../../database/dao/workTimeDao";
import type { TerminalEventKind } from "../../terminal/terminalEventKind";
import { isInterruptionNote } from "../terminal/sessionNotes";

export type MarkKind = "turn" | "work" | "stop" | "interruption" | "activity";
export type SessionMark = { kind: MarkKind; at: number };

const EVENT_MARKS: Record<TerminalEventKind, MarkKind> = { started: "turn", prompt: "turn", skill: "work", file_edit: "work", command: "work", waiting: "stop", attention: "stop", ended: "stop" };
const ANSWERED_STATUS = "answered";

export function sessionMarks(activity: SessionActivity): SessionMark[] {
  const events = activity.events.map((event) => ({ kind: EVENT_MARKS[event.kind], at: event.at.getTime() }));
  const replies = activity.replies.map((reply) => ({ kind: "activity" as const, at: reply.at.getTime() }));
  const answers = activity.requests.flatMap((request) => (request.status === ANSWERED_STATUS && request.answeredAt ? [{ kind: "activity" as const, at: request.answeredAt.getTime() }] : []));
  const interruptions = activity.notes.filter((note) => isInterruptionNote(note.content)).map((note) => ({ kind: "interruption" as const, at: note.at.getTime() }));
  return [...events, ...replies, ...answers, ...interruptions].sort((left, right) => left.at - right.at);
}
