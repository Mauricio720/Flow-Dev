import { and, desc, eq, isNull } from "drizzle-orm";
import type { PlanRunTurnState } from "../../../../application/database/dao/planRunWorkerDao";
import type { Database } from "../../client";
import { taskTerminalEvents, taskTerminalMessages } from "../../schema";

const TURN_ENDED_EVENT = "waiting";
const USER_ROLE = "user";
const ASSISTANT_ROLE = "assistant";

export async function planRunTurnState(database: Database, sessionId: string): Promise<PlanRunTurnState> {
  const [turn, user, queued, assistant] = await Promise.all([lastTurnEnded(database, sessionId), lastMessage(database, sessionId, USER_ROLE), queuedMessage(database, sessionId), lastMessage(database, sessionId, ASSISTANT_ROLE)]);
  return { lastTurnEndedAt: turn?.occurredAt ?? null, lastUserMessageAt: user?.occurredAt ?? null, queued: queued !== undefined, lastAssistantText: assistant?.content ?? null };
}

async function lastTurnEnded(database: Database, sessionId: string) {
  const [row] = await database.select({ occurredAt: taskTerminalEvents.occurredAt }).from(taskTerminalEvents).where(and(eq(taskTerminalEvents.sessionId, sessionId), eq(taskTerminalEvents.kind, TURN_ENDED_EVENT))).orderBy(desc(taskTerminalEvents.occurredAt)).limit(1);
  return row;
}

async function lastMessage(database: Database, sessionId: string, role: string) {
  const [row] = await database.select({ occurredAt: taskTerminalMessages.occurredAt, content: taskTerminalMessages.content }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, role))).orderBy(desc(taskTerminalMessages.occurredAt)).limit(1);
  return row;
}

async function queuedMessage(database: Database, sessionId: string) {
  const filter = and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, USER_ROLE), isNull(taskTerminalMessages.deliveredAt), eq(taskTerminalMessages.undelivered, false));
  const [row] = await database.select({ id: taskTerminalMessages.id }).from(taskTerminalMessages).where(filter).limit(1);
  return row;
}
