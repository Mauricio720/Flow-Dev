import { and, desc, eq, sql } from "drizzle-orm";
import { taskIssueClaims, taskIssueSnapshots, taskIssueSources, tasks, users } from "../../schema";
import type { Database } from "../../client";
import type { ActiveQuery, ActiveWorkRecord } from "../../../../application/database/dao/issueClaimDao";
import { readProgressFacts } from "./workProgressReads";
import { lastActivitySql } from "./workActivityReads";

const CLAIMED_STATE = "claimed";

export async function readActive(database: Database, query: ActiveQuery) {
  const mine = query.operatorUserId ? eq(taskIssueClaims.operatorUserId, query.operatorUserId) : undefined;
  const active = database.select({ claimId: sql<string>`${taskIssueClaims.id}`.as("claim_id"), claimedAt: taskIssueClaims.claimedAt, taskId: sql<string>`${tasks.id}`.as("task_id"), title: taskIssueSnapshots.title, issueNumber: taskIssueSources.issueNumber, issueUrl: taskIssueSources.issueUrl, operatorId: sql<string>`${users.id}`.as("operator_id"), operatorName: users.displayName, fallbackOperatorName: users.name, planningStatus: tasks.planningStatus, activityAt: lastActivitySql().as("activity_at") }).from(taskIssueClaims).innerJoin(taskIssueSources, eq(taskIssueSources.id, taskIssueClaims.sourceId)).innerJoin(taskIssueSnapshots, eq(taskIssueSnapshots.id, taskIssueSources.currentSnapshotId)).innerJoin(tasks, eq(tasks.id, taskIssueClaims.taskId)).innerJoin(users, eq(users.id, taskIssueClaims.operatorUserId)).where(and(eq(taskIssueClaims.projectId, query.projectId), eq(taskIssueClaims.state, CLAIMED_STATE), mine)).as("active_work");
  const after = query.after && sql`(${active.activityAt}::timestamptz, ${active.claimId}) < (${query.after.activityAt}::timestamptz, ${query.after.id}::uuid)`;
  const rows = await database.select().from(active).where(after || undefined).orderBy(desc(sql`${active.activityAt}::timestamptz`), desc(active.claimId)).limit(query.limit + 1);
  const page = rows.slice(0, query.limit);
  const facts = await readProgressFacts(database, page.map((row) => ({ taskId: row.taskId, planningStatus: row.planningStatus })));
  const items: ActiveWorkRecord[] = page.map((row) => ({ taskId: row.taskId, title: row.title, issueNumber: row.issueNumber, issueUrl: row.issueUrl, operatorId: row.operatorId, operatorName: row.operatorName ?? row.fallbackOperatorName, stage: row.planningStatus, blockReason: null, claimedAt: row.claimedAt!.toISOString(), lastActivityAt: new Date(row.activityAt).toISOString(), facts: facts.get(row.taskId)! }));
  const last = page.at(-1);
  return { items, nextCursor: null, lastKey: rows.length > query.limit && last ? { activityAt: last.activityAt, id: last.claimId } : null };
}
