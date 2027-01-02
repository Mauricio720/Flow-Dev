import { and, asc, eq, gte, inArray } from "drizzle-orm";
import type { MapConnection, MapEntity } from "../../../../application/application-map/mapTypes";
import type { MapRevisionState } from "../../../../application/application-map/mapAtRevision";
import { mapConnections, mapEntities, mapEntityGuides, mapRevisions, projectMaps, taskIssueSources, taskMapLinks, tasks } from "../../schema";
import type { Database } from "../../client";

export type MapContextLinkRow = Awaited<ReturnType<typeof readLinkRows>>[number];
export type MapContextGuideRow = typeof mapEntityGuides.$inferSelect;

export function readLinkRows(database: Database, taskId: string, projectId: string) {
  return database.select({ link: taskMapLinks, issueNumber: taskIssueSources.issueNumber, mapRevision: projectMaps.revisionNumber, mapId: projectMaps.id }).from(tasks)
    .innerJoin(taskIssueSources, and(eq(taskIssueSources.taskId, tasks.id), eq(taskIssueSources.projectId, projectId)))
    .innerJoin(taskMapLinks, eq(taskMapLinks.taskId, tasks.id)).innerJoin(projectMaps, and(eq(projectMaps.id, taskMapLinks.mapId), eq(projectMaps.projectId, projectId)))
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId))).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
}

export async function readMapRows(database: Database, rows: MapContextLinkRow[]) {
  const { mapId } = rows[0]!;
  const minRevision = Math.min(...rows.map(({ link }) => link.baseRevision));
  const entityIds = [...new Set(rows.flatMap(({ link }) => link.entityId ? [link.entityId] : []))];
  const [entities, connections, revisions, guides] = await Promise.all([
    database.select().from(mapEntities).where(eq(mapEntities.mapId, mapId)).orderBy(asc(mapEntities.id)),
    database.select().from(mapConnections).where(eq(mapConnections.mapId, mapId)).orderBy(asc(mapConnections.id)),
    database.select().from(mapRevisions).where(and(eq(mapRevisions.mapId, mapId), gte(mapRevisions.number, minRevision + 1))).orderBy(asc(mapRevisions.number)),
    database.select().from(mapEntityGuides).where(and(eq(mapEntityGuides.mapId, mapId), inArray(mapEntityGuides.entityId, entityIds))).orderBy(asc(mapEntityGuides.createdAt), asc(mapEntityGuides.id)),
  ]);
  const snapshot = { revision: rows[0]!.mapRevision, layout: 0, entities: entities.map(toEntity), connections: connections.map(toConnection), positions: [] };
  return { snapshot, revisions: revisions.map(toRevision), guides };
}

function toEntity(row: typeof mapEntities.$inferSelect): MapEntity {
  return { id: row.id, parentId: row.parentId, type: row.type as MapEntity["type"], name: row.name, technology: row.technology, responsibility: row.responsibility, state: row.state as MapEntity["state"], codeRefs: row.codeRefs as MapEntity["codeRefs"], version: row.version, removedAt: row.removedAt?.toISOString() ?? null };
}

function toConnection(row: typeof mapConnections.$inferSelect): MapConnection {
  return { id: row.id, sourceId: row.sourceId, targetId: row.targetId, type: row.type as MapConnection["type"], direction: row.direction as MapConnection["direction"], protocol: row.protocol, evidence: row.evidence, version: row.version, removedAt: row.removedAt?.toISOString() ?? null };
}

function toRevision(row: typeof mapRevisions.$inferSelect): MapRevisionState {
  return { number: row.number, itemKind: row.itemKind as MapRevisionState["itemKind"], itemId: row.itemId, before: row.before as MapRevisionState["before"], after: row.after as MapRevisionState["after"] };
}
