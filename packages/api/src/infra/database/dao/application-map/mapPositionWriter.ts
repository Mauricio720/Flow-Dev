import { and, eq, inArray, isNull } from "drizzle-orm";
import { mapEntities, mapPositions, projectMaps } from "../../schema";
import type { Database } from "../../client";

export async function saveMapPositions(database: Database, projectId: string, positions: { entityId: string; x: number; y: number }[]) {
  return database.transaction(async (tx) => {
    const [map] = await tx.select().from(projectMaps).where(eq(projectMaps.projectId, projectId)).for("update");
    if (!map) return 0;
    const entities = await tx.select({ id: mapEntities.id }).from(mapEntities).where(and(eq(mapEntities.mapId, map.id), isNull(mapEntities.removedAt), inArray(mapEntities.id, positions.map((position) => position.entityId))));
    if (entities.length !== positions.length) return -1;
    for (const position of positions) await tx.insert(mapPositions).values({ view: "system_design", ...position }).onConflictDoUpdate({ target: [mapPositions.view, mapPositions.entityId], set: { x: position.x, y: position.y } });
    await tx.update(projectMaps).set({ layoutVersion: map.layoutVersion + 1 }).where(eq(projectMaps.id, map.id));
    return map.layoutVersion + 1;
  });
}
