import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { ENDED_BY_PERSON_NOTE, INTERRUPTED_BY_PERSON_NOTE } from "../../../../application/services/terminal/sessionNotes";
import { isUsageLimitNote } from "../../../../application/services/terminal/usageLimitNote";
import type { Database } from "../../client";
import { taskTerminalMessages, taskTerminalSessions } from "../../schema";
import { latestUsageLimitNote } from "../review/latestUsageLimitNote";

export const ACTIVE_SESSION_STATUSES = ["opening", "unconfirmed", "running", "asking"];
const SYSTEM_ROLE = "system";
const USER_ROLE = "user";
const ASSISTANT_ROLE = "assistant";
const NO_HALT = { usageLimited: null, usageLimitedAt: null, interruptedByOperatorAt: null };

type Session = typeof taskTerminalSessions.$inferSelect;
type Standing = { sessionId: string; at: Date; roles: string[] };

export async function sessionHalt(database: Database, session: Session | null) {
  if (!session || ACTIVE_SESSION_STATUSES.includes(session.status)) return NO_HALT;
  if (session.status === "launch_failed" && session.launchError && isUsageLimitNote(session.launchError)) return { ...NO_HALT, usageLimited: session.launchError, usageLimitedAt: session.launchFailedAt };
  const [limit, interruptedAt] = await Promise.all([standingUsageLimit(database, session.id), standingInterruption(database, session.id)]);
  return { usageLimited: limit?.content ?? null, usageLimitedAt: limit?.at ?? null, interruptedByOperatorAt: interruptedAt };
}

export async function stoppedByOperator(database: Database, sessionId: string | null) {
  if (!sessionId) return false;
  const [ended, interruptedAt, interrupting] = await Promise.all([endedByPerson(database, sessionId), standingInterruption(database, sessionId), pendingInterrupt(database, sessionId)]);
  return ended || interrupting || interruptedAt !== null;
}

async function endedByPerson(database: Database, sessionId: string) {
  const [note] = await database.select({ id: taskTerminalMessages.id }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, SYSTEM_ROLE), eq(taskTerminalMessages.content, ENDED_BY_PERSON_NOTE))).limit(1);
  return note !== undefined;
}

async function pendingInterrupt(database: Database, sessionId: string) {
  const [session] = await database.select({ at: taskTerminalSessions.interruptRequestedAt }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
  return Boolean(session?.at);
}

export async function standingUsageLimit(database: Database, sessionId: string) {
  const note = await latestUsageLimitNote(database, sessionId);
  if (!note) return null;
  return await movedOn(database, { sessionId, at: note.at, roles: [USER_ROLE, ASSISTANT_ROLE] }) ? null : note;
}

async function standingInterruption(database: Database, sessionId: string) {
  const [note] = await database.select({ at: taskTerminalMessages.occurredAt }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, SYSTEM_ROLE), eq(taskTerminalMessages.content, INTERRUPTED_BY_PERSON_NOTE))).orderBy(desc(taskTerminalMessages.occurredAt)).limit(1);
  if (!note) return null;
  return await movedOn(database, { sessionId, at: note.at, roles: [USER_ROLE] }) ? null : note.at;
}

async function movedOn(database: Database, { sessionId, at, roles }: Standing) {
  const [later] = await database.select({ id: taskTerminalMessages.id }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), inArray(taskTerminalMessages.role, roles), eq(taskTerminalMessages.undelivered, false), gt(taskTerminalMessages.occurredAt, at))).limit(1);
  return later !== undefined;
}
