import { asc, eq } from "drizzle-orm";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import { mapConnections, mapEntities, mapPositions, projectMaps } from "../../schema";
import type { Database } from "../../client";

export async function readMapSnapshot(database: Pick<Database, "select">, projectId: string): Promise<MapSnapshot | null> {
  const [map] = await database.select().from(projectMaps).where(eq(projectMaps.projectId, projectId)).limit(1);
  if (!map) return null;
  const [entities, connections, positions] = await Promise.all([
    database.select().from(mapEntities).where(eq(mapEntities.mapId, map.id)).orderBy(asc(mapEntities.id)),
    database.select().from(mapConnections).where(eq(mapConnections.mapId, map.id)).orderBy(asc(mapConnections.id)),
    database.select().from(mapPositions).innerJoin(mapEntities, eq(mapPositions.entityId, mapEntities.id)).where(eq(mapEntities.mapId, map.id)),
  ]);
  return { revision: map.revisionNumber, layout: map.layoutVersion, entities: entities.map(mapEntity), connections: connections.map(mapConnection), positions: positions.map(({ map_positions: position }) => ({ entityId: position.entityId, x: position.x, y: position.y })) };
}

export async function readMapVersion(database: Pick<Database, "select">, projectId: string) {
  const [map] = await database.select({ revision: projectMaps.revisionNumber, layout: projectMaps.layoutVersion }).from(projectMaps).where(eq(projectMaps.projectId, projectId)).limit(1);
  return map ?? null;
}

function mapEntity(row: typeof mapEntities.$inferSelect) {
  return { id: row.id, parentId: row.parentId, type: row.type as MapSnapshot["entities"][number]["type"], name: row.name, technology: row.technology, responsibility: row.responsibility, state: row.state as MapSnapshot["entities"][number]["state"], codeRefs: row.codeRefs as MapSnapshot["entities"][number]["codeRefs"], version: row.version, removedAt: row.removedAt?.toISOString() ?? null };
}

function mapConnection(row: typeof mapConnections.$inferSelect) {
  return { id: row.id, sourceId: row.sourceId, targetId: row.targetId, type: row.type as MapSnapshot["connections"][number]["type"], direction: row.direction as MapSnapshot["connections"][number]["direction"], protocol: row.protocol, evidence: row.evidence, version: row.version, removedAt: row.removedAt?.toISOString() ?? null };
}
