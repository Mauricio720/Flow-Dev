import { and, eq, isNull, notInArray, sql } from "drizzle-orm";
import { transferNote } from "../../../../application/services/machines/transferCopy";
import { FINAL_SESSION_STATUSES } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskTerminalMessages, taskTerminalSessions } from "../../schema";
import { DrizzleSessionMessageDao } from "../terminal/drizzleSessionMessageDao";
import { DrizzleSessionRequestDao } from "../terminal/drizzleSessionRequestDao";

const sessions = taskTerminalSessions;
const messages = taskTerminalMessages;
const TRANSFER_END_REASON = "machine_transfer";

type EndInput = { taskId: string; name: string; at: Date };

function openSessionsOf(taskId: string) {
  return and(eq(sessions.taskId, taskId), notInArray(sessions.status, [...FINAL_SESSION_STATUSES]));
}

async function closeConversation(database: Database, sessionId: string, input: EndInput) {
  await new DrizzleSessionRequestDao(database).cancelPending(sessionId, input.at);
  await database.update(messages).set({ undelivered: true }).where(and(eq(messages.sessionId, sessionId), eq(messages.role, "user"), isNull(messages.deliveredAt)));
  await new DrizzleSessionMessageDao(database).insertSystemMessage({ sessionId, content: transferNote(input.name), occurredAt: input.at });
}

export async function endOpenSessions(database: Database, input: EndInput) {
  const changes = { status: "ended", endReason: TRANSFER_END_REASON, endedAt: sql`${sessions.lastSignalAt}`, interruptRequestedAt: null, endRequestedAt: null };
  const ended = await database.update(sessions).set(changes).where(openSessionsOf(input.taskId)).returning({ id: sessions.id });
  for (const { id } of ended) await closeConversation(database, id, input);
  return ended.length;
}

export async function hasInterruptedSession(database: Database, taskId: string) {
  const [row] = await database.select({ id: sessions.id }).from(sessions).where(and(eq(sessions.taskId, taskId), eq(sessions.status, "interrupted"))).limit(1);
  return row !== undefined;
}
