import { and, eq } from "drizzle-orm";
import type { MapEntityAcceptanceInput, MapEntityAcceptanceResult } from "../../../../application/database/dao/mapEntityAcceptanceDao";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import { taskCommandReceipts, taskDraftRevisions } from "../../schema";
import type { Database } from "../../client";
import { toTaskRevision } from "../tasks/taskDaoMapping";

export async function readReceipt(database: Database, input: MapEntityAcceptanceInput, hash: string) {
  const row = (await database.select().from(taskCommandReceipts).where(and(eq(taskCommandReceipts.projectId, input.projectId), eq(taskCommandReceipts.actorUserId, input.actorUserId), eq(taskCommandReceipts.action, "acceptMapEntity"), eq(taskCommandReceipts.requestKey, input.requestKey))).limit(1))[0];
  if (!row) return null;
  if (row.payloadHash !== hash) throw new TaskError("request_key_reused");
  const result = row.acceptedResult as { revisionId: string; version: number; entityId: string };
  const revision = (await database.select().from(taskDraftRevisions).where(and(eq(taskDraftRevisions.taskId, input.taskId), eq(taskDraftRevisions.id, result.revisionId))).limit(1))[0];
  if (!revision) throw new TaskError("invalid_stored_content");
  return { revision: toTaskRevision(revision), version: result.version, entityId: result.entityId } satisfies MapEntityAcceptanceResult;
}

export async function insertReceipt(database: Database, input: MapEntityAcceptanceInput, hash: string, result: MapEntityAcceptanceResult) {
  await database.insert(taskCommandReceipts).values({ projectId: input.projectId, actorUserId: input.actorUserId, action: "acceptMapEntity", requestKey: input.requestKey, payloadHash: hash, taskId: input.taskId, revisionId: result.revision.id, acceptedResult: { revisionId: result.revision.id, version: result.version, entityId: result.entityId } });
}
