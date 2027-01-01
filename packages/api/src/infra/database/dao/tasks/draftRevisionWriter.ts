import { desc, eq } from "drizzle-orm";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import { taskDraftRevisions } from "../../schema";
import type { Database } from "../../client";

export async function insertDraftRevision(database: Database, input: { taskId: string; parentRevisionId: string | null; operationId?: string; createdByUserId: string; draft: unknown; evidenceBindings: unknown[]; manuallyEditedPaths?: string[] }) {
  const previous = await database.select({ revisionNumber: taskDraftRevisions.revisionNumber }).from(taskDraftRevisions).where(eq(taskDraftRevisions.taskId, input.taskId)).orderBy(desc(taskDraftRevisions.revisionNumber)).limit(1);
  const [revision] = await database.insert(taskDraftRevisions).values({ taskId: input.taskId, revisionNumber: (previous[0]?.revisionNumber ?? 0) + 1, parentRevisionId: input.parentRevisionId, operationId: input.operationId, canonicalDraft: input.draft, evidenceBindings: input.evidenceBindings, manuallyEditedPaths: input.manuallyEditedPaths ?? [], createdByUserId: input.createdByUserId }).returning();
  if (!revision) throw new TaskError("service_unavailable");
  return revision;
}
