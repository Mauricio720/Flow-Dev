import { and, eq } from "drizzle-orm";
import { parseIssueDraft } from "../../../../application/services/tasks/draftRules";
import type { PublicationAttempt } from "../../../../application/database/dao/taskPublicationDao";
import { projectMaps, taskDraftRevisions, taskMapLinks, tasks } from "../../schema";
import type { Database } from "../../client";

export async function insertPublishedLinks(database: Database, attempt: PublicationAttempt, now: Date) {
  const revision = (await database.select({ canonicalDraft: taskDraftRevisions.canonicalDraft }).from(taskDraftRevisions).where(and(eq(taskDraftRevisions.taskId, attempt.taskId), eq(taskDraftRevisions.id, attempt.revisionId))).limit(1))[0];
  const task = (await database.select({ projectId: tasks.projectId }).from(tasks).where(eq(tasks.id, attempt.taskId)).limit(1))[0];
  const map = task ? (await database.select({ id: projectMaps.id }).from(projectMaps).where(eq(projectMaps.projectId, task.projectId)).limit(1))[0] : undefined;
  if (!revision || !map) return;
  const targets = parseIssueDraft(revision.canonicalDraft).mapTargets.filter((target) => target.kind !== "new_entity");
  if (targets.length === 0) return;
  const rows = targets.map((target) => ({ taskId: attempt.taskId, mapId: map.id, entityId: target.kind === "entity" ? target.itemId : null, connectionId: target.kind === "connection" ? target.itemId : null, operation: target.operation, intent: target.intent, baseRevision: target.baseRevision, version: 1, createdByUserId: attempt.publisherUserId, updatedByUserId: attempt.publisherUserId, createdAt: now, updatedAt: now }));
  await database.insert(taskMapLinks).values(rows).onConflictDoNothing();
}
