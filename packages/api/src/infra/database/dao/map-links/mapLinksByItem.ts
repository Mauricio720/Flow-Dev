import { and, desc, eq, sql } from "drizzle-orm";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import { workProgressOf } from "../../../../application/services/assigned-issues/workStageRule";
import { readProgressFacts } from "../assigned-issues/workProgressReads";
import { taskIssueClaims, taskIssueSources, taskIssueSnapshots, taskMapLinks, tasks, users } from "../../schema";
import type { Database } from "../../client";

type Cursor = { createdAt: string; id: string };

export async function readMapLinksByItem(database: Database, input: { projectId: string; kind: "entity" | "connection"; itemId: string; cursor?: string; limit: number }) {
  const after = input.cursor ? decodeCursor(input.cursor) : null;
  const itemColumn = input.kind === "entity" ? taskMapLinks.entityId : taskMapLinks.connectionId;
  const rows = await database.select({ link: taskMapLinks, issueNumber: taskIssueSources.issueNumber, issueUrl: taskIssueSources.issueUrl, issueTitle: taskIssueSnapshots.title, taskId: tasks.id, planningStatus: tasks.planningStatus, operatorName: users.displayName, fallbackOperatorName: users.name }).from(taskMapLinks).innerJoin(tasks, eq(tasks.id, taskMapLinks.taskId)).innerJoin(taskIssueSources, and(eq(taskIssueSources.taskId, tasks.id), eq(taskIssueSources.projectId, input.projectId))).innerJoin(taskIssueSnapshots, eq(taskIssueSnapshots.id, taskIssueSources.currentSnapshotId)).leftJoin(taskIssueClaims, and(eq(taskIssueClaims.taskId, tasks.id), eq(taskIssueClaims.state, "claimed"))).leftJoin(users, eq(users.id, taskIssueClaims.operatorUserId)).where(and(eq(tasks.projectId, input.projectId), eq(itemColumn, input.itemId), after ? sql`(${taskMapLinks.createdAt}, ${taskMapLinks.id}) < (${after.createdAt}::timestamptz, ${after.id}::uuid)` : undefined)).orderBy(desc(taskMapLinks.createdAt), desc(taskMapLinks.id)).limit(input.limit + 1);
  const page = rows.slice(0, input.limit);
  const facts = await readProgressFacts(database, page.map((row) => ({ taskId: row.taskId, planningStatus: row.planningStatus })));
  const items = page.map((row) => ({ link: row.link, issueNumber: row.issueNumber, issueTitle: row.issueTitle, issueUrl: row.issueUrl, createdAt: row.link.createdAt, operatorName: row.operatorName ?? row.fallbackOperatorName ?? null, progress: workProgressOf(facts.get(row.taskId)!) }));
  const last = page.at(-1);
  return { items, nextCursor: rows.length > input.limit && last ? encodeCursor({ createdAt: last.link.createdAt.toISOString(), id: last.link.id }) : null };
}

function encodeCursor(cursor: Cursor) { return Buffer.from(JSON.stringify(cursor)).toString("base64url"); }
function decodeCursor(cursor: string): Cursor {
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as Partial<Cursor>;
    if (typeof value.createdAt !== "string" || Number.isNaN(Date.parse(value.createdAt)) || typeof value.id !== "string") throw new Error();
    return { createdAt: value.createdAt, id: value.id };
  } catch { throw new TaskError("invalid_cursor"); }
}
