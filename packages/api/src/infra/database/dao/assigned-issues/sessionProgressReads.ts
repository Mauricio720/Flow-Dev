import { and, desc, inArray, notInArray } from "drizzle-orm";
import type { SessionProgress } from "../../../../application/services/assigned-issues/workProgressContracts";
import type { SessionAgent } from "../../../../application/terminal/sessionAgentCatalog";
import { FINAL_SESSION_STATUSES, type TerminalSessionStatus } from "../../../../application/terminal/terminalSessionStatus";
import type { Database } from "../../client";
import { taskTerminalSessions } from "../../schema";

type SessionFacts = { latest: SessionProgress | null; hasActiveSession: boolean };

export async function readSessionProgress(database: Database, taskIds: string[]) {
  const latestRows = await database.selectDistinctOn([taskTerminalSessions.taskId], { taskId: taskTerminalSessions.taskId, agent: taskTerminalSessions.agent, status: taskTerminalSessions.status }).from(taskTerminalSessions).where(inArray(taskTerminalSessions.taskId, taskIds)).orderBy(taskTerminalSessions.taskId, desc(taskTerminalSessions.openedAt));
  const activeRows = await database.selectDistinct({ taskId: taskTerminalSessions.taskId }).from(taskTerminalSessions).where(and(inArray(taskTerminalSessions.taskId, taskIds), notInArray(taskTerminalSessions.status, [...FINAL_SESSION_STATUSES])));
  const latest = new Map(latestRows.map((row) => [row.taskId, { agent: row.agent as SessionAgent, status: row.status as TerminalSessionStatus }]));
  const active = new Set(activeRows.map((row) => row.taskId));
  return new Map(taskIds.map((taskId) => [taskId, { latest: latest.get(taskId) ?? null, hasActiveSession: active.has(taskId) } satisfies SessionFacts]));
}
