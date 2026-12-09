import { and, eq } from "drizzle-orm";
import type { Database } from "../../client";
import { taskAgentAccounts, taskTerminalSessions } from "../../schema";

export async function sessionAccountChanged(database: Database, sessionId: string) {
  const [row] = await database.select({ sessionAccountId: taskTerminalSessions.agentAccountId, chosenAccountId: taskAgentAccounts.accountId }).from(taskTerminalSessions).leftJoin(taskAgentAccounts, and(eq(taskAgentAccounts.taskId, taskTerminalSessions.taskId), eq(taskAgentAccounts.provider, taskTerminalSessions.agent))).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
  if (!row) return false;
  return (row.chosenAccountId ?? null) !== (row.sessionAccountId ?? null);
}
