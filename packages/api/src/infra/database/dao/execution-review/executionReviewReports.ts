import { and, desc, eq, gt, isNull, like, not, sql } from "drizzle-orm";
import type { CapturedReport } from "../../../../application/database/dao/executionReviewDao";
import { EXECUTION_REVIEW_FENCE } from "../../../../application/services/execution-review/executionReviewBlock";
import type { Database } from "../../client";
import { taskArtifactVersions, taskArtifacts, taskTerminalEvents, taskTerminalMessages, taskTerminalSessions } from "../../schema";
import { noPendingRequest, noQueuedMessage } from "../terminal/directExecutionFinishConditions";

const WAITING_STATUS = "waiting";
const ASSISTANT_ROLE = "assistant";
const USER_ROLE = "user";
const NO_VERSION = 0;
const TURN_ENDED_EVENT = "waiting";
const messages = taskTerminalMessages;
const sessions = taskTerminalSessions;
const fencePattern = `%\`\`\`${EXECUTION_REVIEW_FENCE}%`;
const lastUserMessageAt = sql`coalesce((select max(user_message.occurred_at) from ${messages} as user_message where user_message.session_id = ${sessions.id} and user_message.role = ${USER_ROLE}), 'epoch'::timestamptz)`;

export async function pendingReportTextOf(database: Database, sessionId: string): Promise<string | null> {
  const turnFinished = and(eq(sessions.id, sessionId), eq(sessions.status, WAITING_STATUS), noPendingRequest, noQueuedMessage);
  const answer = and(eq(messages.role, ASSISTANT_ROLE), like(messages.content, fencePattern), gt(messages.occurredAt, lastUserMessageAt));
  const [row] = await database.select({ content: messages.content }).from(messages).innerJoin(sessions, eq(sessions.id, messages.sessionId)).where(and(turnFinished, answer)).orderBy(desc(messages.occurredAt), desc(messages.id)).limit(1);
  return row?.content ?? null;
}

export async function endedTurnWithoutReportOf(database: Database, sessionId: string): Promise<boolean> {
  const turnEndedAfterRequest = sql`exists (select 1 from ${taskTerminalEvents} where ${taskTerminalEvents.sessionId} = ${sessions.id} and ${taskTerminalEvents.kind} = ${TURN_ENDED_EVENT} and ${taskTerminalEvents.occurredAt} > ${lastUserMessageAt})`;
  const turnFinished = and(eq(sessions.id, sessionId), eq(sessions.status, WAITING_STATUS), noPendingRequest, noQueuedMessage, turnEndedAfterRequest);
  const reported = sql`exists (select 1 from ${messages} as report where report.session_id = ${sessions.id} and report.role = ${ASSISTANT_ROLE} and report.content like ${fencePattern} and report.occurred_at > ${lastUserMessageAt})`;
  const [row] = await database.select({ id: sessions.id }).from(sessions).where(and(turnFinished, not(reported))).limit(1);
  return row !== undefined;
}

export async function capturedReportOf(database: Database, taskId: string, path: string): Promise<CapturedReport | null> {
  const [artifact] = await database.select({ id: taskArtifacts.id, version: taskArtifacts.latestVersion }).from(taskArtifacts).where(and(eq(taskArtifacts.taskId, taskId), eq(taskArtifacts.relativePath, path), isNull(taskArtifacts.lastFailure), gt(taskArtifacts.latestVersion, NO_VERSION))).limit(1);
  if (!artifact) return null;
  const [row] = await database.select({ id: taskArtifactVersions.id, content: taskArtifactVersions.content }).from(taskArtifactVersions).where(and(eq(taskArtifactVersions.artifactId, artifact.id), eq(taskArtifactVersions.version, artifact.version))).limit(1);
  return row ? { artifactId: artifact.id, version: artifact.version, versionId: row.id, content: row.content } : null;
}

export async function reportContentOf(database: Database, artifactId: string, version: number): Promise<string | null> {
  const [row] = await database.select({ content: taskArtifactVersions.content }).from(taskArtifactVersions).where(and(eq(taskArtifactVersions.artifactId, artifactId), eq(taskArtifactVersions.version, version))).limit(1);
  return row?.content ?? null;
}
