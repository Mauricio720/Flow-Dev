import { and, eq, inArray } from "drizzle-orm";
import type { UnresolvedPublication } from "../../../../application/database/dao/taskPublicationDao";
import { taskPublicationAttempts } from "../../schema";
import type { Database } from "../../client";

const UNRESOLVED_OUTCOMES = ["dispatching", "uncertain"];

export async function findUnresolvedPublication(database: Database, taskId: string): Promise<UnresolvedPublication | null> {
  const row = (await database.select().from(taskPublicationAttempts).where(and(eq(taskPublicationAttempts.taskId, taskId), inArray(taskPublicationAttempts.outcome, UNRESOLVED_OUTCOMES))).limit(1))[0];
  if (!row) return null;
  return { taskId, attemptId: row.id, revisionId: row.revisionId, repositoryId: row.repositoryId, publisherGithubId: row.publisherGithubId, title: row.titleSnapshot, bodyMarkdown: row.bodySnapshot, assignToSelf: row.assignToSelf, dispatchedAt: row.dispatchStartedAt ?? row.approvedAt };
}
