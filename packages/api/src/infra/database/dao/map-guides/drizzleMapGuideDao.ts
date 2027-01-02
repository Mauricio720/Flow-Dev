import { and, count, eq } from "drizzle-orm";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import type { AddMapGuideInput, MapGuide, MapGuideDao, MapGuideKind } from "../../../../application/database/dao/mapGuideDao";
import { mapEntities, mapEntityGuides, projectMaps, users } from "../../schema";
import type { Database } from "../../client";

const MAX_GUIDES_PER_ENTITY = 20;

type EntityLookup = { projectId: string; entityId: string; lock?: boolean };
type GuideKey = { mapId: string; entityId: string; kind: string; path: string };

export class DrizzleMapGuideDao implements MapGuideDao {
  constructor(private readonly database: Database) {}

  async byEntity(projectId: string, entityId: string): Promise<MapGuide[] | null> {
    const entity = await entityInProject(this.database, { projectId, entityId });
    if (!entity) return null;
    const rows = await this.database.select({ guide: mapEntityGuides, displayName: users.displayName, name: users.name }).from(mapEntityGuides).innerJoin(users, eq(users.id, mapEntityGuides.createdByUserId)).where(and(eq(mapEntityGuides.mapId, entity.mapId), eq(mapEntityGuides.entityId, entityId))).orderBy(mapEntityGuides.createdAt, mapEntityGuides.id);
    return rows.map(({ guide, displayName, name }) => ({ ...guide, kind: guide.kind as MapGuideKind, createdByName: displayName ?? name }));
  }

  add(input: AddMapGuideInput): Promise<MapGuide> {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const entity = await entityInProject(database, { projectId: input.projectId, entityId: input.entityId, lock: true });
      if (!entity) throw new TaskError("task_unavailable");
      const key = { mapId: entity.mapId, entityId: input.entityId, kind: input.guide.kind, path: input.guide.path };
      const current = await findGuide(database, key);
      if (current) return current;
      const totals = await database.select({ value: count() }).from(mapEntityGuides).where(and(eq(mapEntityGuides.mapId, entity.mapId), eq(mapEntityGuides.entityId, input.entityId)));
      if ((totals[0]?.value ?? 0) >= MAX_GUIDES_PER_ENTITY) throw new TaskError("map_guide_invalid");
      const [inserted] = await database.insert(mapEntityGuides).values({ mapId: entity.mapId, entityId: input.entityId, kind: input.guide.kind, name: input.guide.name, path: input.guide.path, otherPaths: input.guide.otherPaths, createdByUserId: input.actorUserId }).onConflictDoNothing().returning();
      return inserted ? guideView(database, inserted) : (await findGuide(database, key))!;
    });
  }

  async remove(projectId: string, guideId: string) {
    const guide = await this.database.select({ id: mapEntityGuides.id }).from(mapEntityGuides).innerJoin(projectMaps, eq(projectMaps.id, mapEntityGuides.mapId)).where(and(eq(projectMaps.projectId, projectId), eq(mapEntityGuides.id, guideId))).limit(1);
    if (!guide[0]) throw new TaskError("task_unavailable");
    await this.database.delete(mapEntityGuides).where(eq(mapEntityGuides.id, guideId));
  }
}

async function entityInProject(database: Database, { projectId, entityId, lock = false }: EntityLookup) {
  let query = database.select({ mapId: mapEntities.mapId }).from(mapEntities).innerJoin(projectMaps, eq(projectMaps.id, mapEntities.mapId)).where(and(eq(projectMaps.projectId, projectId), eq(mapEntities.id, entityId))).limit(1);
  if (lock) query = query.for("update") as typeof query;
  return (await query)[0] ?? null;
}

async function findGuide(database: Database, { mapId, entityId, kind, path }: GuideKey): Promise<MapGuide | null> {
  const row = (await database.select().from(mapEntityGuides).where(and(eq(mapEntityGuides.mapId, mapId), eq(mapEntityGuides.entityId, entityId), eq(mapEntityGuides.kind, kind), eq(mapEntityGuides.path, path))).limit(1))[0];
  return row ? guideView(database, row) : null;
}

async function guideView(database: Database, guide: typeof mapEntityGuides.$inferSelect): Promise<MapGuide> {
  const author = (await database.select({ displayName: users.displayName, name: users.name }).from(users).where(eq(users.id, guide.createdByUserId)).limit(1))[0];
  return { ...guide, kind: guide.kind as MapGuideKind, createdByName: author?.displayName ?? author?.name ?? null };
}
