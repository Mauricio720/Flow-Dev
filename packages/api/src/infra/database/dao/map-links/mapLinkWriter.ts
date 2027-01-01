import { and, eq, sql } from "drizzle-orm";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import type { MapLinkDao, MapLinkMutationInput, MapLinkRecord } from "../../../../application/database/dao/mapLinkDao";
import { mapConnections, mapEntities, projectMaps, taskDraftRevisions, taskMapLinks, taskPublicationAttempts, tasks } from "../../schema";
import type { Database } from "../../client";
import { assertTaskAdmissionAllowed } from "../issue-deletion/deletionFence";
import { readMapLinksByTask } from "./mapLinksByTask";
import { readMapLinksByItem } from "./mapLinksByItem";

export class DrizzleMapLinkDao implements MapLinkDao {
  constructor(private readonly database: Database, private readonly now: () => Date = () => new Date()) {}
  add(input: MapLinkMutationInput) { return this.database.transaction((tx) => addLink(tx as unknown as Database, input, this.now())); }
  update(input: MapLinkMutationInput & { linkId: string; expectedVersion: number }) { return this.database.transaction((tx) => updateLink(tx as unknown as Database, input, this.now())); }
  remove(input: Parameters<MapLinkDao["remove"]>[0]) { return this.database.transaction((tx) => removeLink(tx as unknown as Database, input)); }
  byTask(input: Parameters<MapLinkDao["byTask"]>[0]) { return readMapLinksByTask(this.database, input.projectId, input.taskId); }
  byItem(input: Parameters<MapLinkDao["byItem"]>[0]) { return readMapLinksByItem(this.database, input); }
}

async function addLink(database: Database, input: MapLinkMutationInput, now: Date): Promise<MapLinkRecord> {
  const task = await lockTask(database, input.projectId, input.taskId);
  await assertTaskAdmissionAllowed(database, task.id);
  const map = await findMap(database, task.projectId);
  await assertActiveTarget(database, map.id, input.target);
  const [row] = await database.insert(taskMapLinks).values({ taskId: task.id, mapId: map.id, entityId: input.target.kind === "entity" ? input.target.itemId : null, connectionId: input.target.kind === "connection" ? input.target.itemId : null, operation: input.target.operation, intent: input.target.intent, baseRevision: map.revisionNumber, version: 1, createdByUserId: input.actorUserId, updatedByUserId: input.actorUserId, createdAt: now, updatedAt: now }).onConflictDoNothing().returning();
  if (!row) throw new TaskError("map_link_conflict");
  return row;
}

async function updateLink(database: Database, input: MapLinkMutationInput & { linkId: string; expectedVersion: number }, now: Date): Promise<MapLinkRecord> {
  const task = await lockTask(database, input.projectId, input.taskId);
  await assertTaskAdmissionAllowed(database, task.id);
  const link = await lockLink(database, input.taskId, input.linkId);
  if (link.version !== input.expectedVersion) throw new TaskError("map_link_conflict");
  const target = input.target.kind === "entity" ? link.entityId : link.connectionId;
  if (!target || target !== input.target.itemId) throw new TaskError("map_target_invalid");
  await assertActiveTarget(database, link.mapId, input.target);
  const [updated] = await database.update(taskMapLinks).set({ operation: input.target.operation, intent: input.target.intent, version: sql`${taskMapLinks.version} + 1`, updatedByUserId: input.actorUserId, updatedAt: now }).where(and(eq(taskMapLinks.id, link.id), eq(taskMapLinks.version, input.expectedVersion))).returning();
  if (!updated) throw new TaskError("map_link_conflict");
  return updated;
}

async function removeLink(database: Database, input: Parameters<MapLinkDao["remove"]>[0]) {
  const task = await lockTask(database, input.projectId, input.taskId);
  await assertTaskAdmissionAllowed(database, task.id);
  const link = await lockLink(database, input.taskId, input.linkId);
  if (link.version !== input.expectedVersion) throw new TaskError("map_link_conflict");
  const links = await database.select({ id: taskMapLinks.id }).from(taskMapLinks).where(eq(taskMapLinks.taskId, input.taskId));
  if (links.length === 1 && await publishedWithTargets(database, input.taskId)) throw new TaskError("map_link_last");
  await database.delete(taskMapLinks).where(and(eq(taskMapLinks.id, link.id), eq(taskMapLinks.version, input.expectedVersion)));
}

async function publishedWithTargets(database: Database, taskId: string) {
  const attempt = (await database.select({ revisionId: taskPublicationAttempts.revisionId }).from(taskPublicationAttempts).where(and(eq(taskPublicationAttempts.taskId, taskId), eq(taskPublicationAttempts.outcome, "created"))).limit(1))[0];
  if (!attempt) return false;
  const revision = (await database.select({ canonicalDraft: taskDraftRevisions.canonicalDraft }).from(taskDraftRevisions).where(eq(taskDraftRevisions.id, attempt.revisionId)).limit(1))[0];
  const targets = (revision?.canonicalDraft as { mapTargets?: unknown[] } | undefined)?.mapTargets;
  return Array.isArray(targets) && targets.some((target) => target && typeof target === "object" && "kind" in target && (target.kind === "entity" || target.kind === "connection"));
}

async function lockTask(database: Database, projectId: string, taskId: string) {
  const task = (await database.select().from(tasks).where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId))).for("update").limit(1))[0];
  if (!task) throw new TaskError("task_unavailable");
  return task;
}

async function lockLink(database: Database, taskId: string, linkId: string) {
  const link = (await database.select().from(taskMapLinks).where(and(eq(taskMapLinks.taskId, taskId), eq(taskMapLinks.id, linkId))).for("update").limit(1))[0];
  if (!link) throw new TaskError("task_unavailable");
  return link;
}

async function findMap(database: Database, projectId: string) {
  const map = (await database.select().from(projectMaps).where(eq(projectMaps.projectId, projectId)).for("update").limit(1))[0];
  if (!map) throw new TaskError("map_target_invalid");
  return map;
}

async function assertActiveTarget(database: Database, mapId: string, target: MapLinkMutationInput["target"]) {
  const table = target.kind === "entity" ? mapEntities : mapConnections;
  const row = (await database.select({ id: table.id }).from(table).where(and(eq(table.mapId, mapId), eq(table.id, target.itemId), sql`${table.removedAt} is null`)).limit(1))[0];
  if (!row) throw new TaskError("map_target_invalid");
}
