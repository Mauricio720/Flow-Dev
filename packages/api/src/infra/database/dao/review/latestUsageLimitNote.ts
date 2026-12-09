import { and, desc, eq, like } from "drizzle-orm";
import { USAGE_LIMIT_NOTE_PREFIX } from "../../../../application/services/terminal/usageLimitNote";
import type { Database } from "../../client";
import { taskTerminalMessages } from "../../schema";

const SYSTEM_ROLE = "system";

export async function latestUsageLimitNote(database: Database, sessionId: string) {
  const [row] = await database.select({ content: taskTerminalMessages.content, at: taskTerminalMessages.occurredAt }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, SYSTEM_ROLE), like(taskTerminalMessages.content, `${USAGE_LIMIT_NOTE_PREFIX}%`))).orderBy(desc(taskTerminalMessages.occurredAt)).limit(1);
  return row ?? null;
}
