import { and, desc, eq, lt } from "drizzle-orm";
import type { MapRevisionItem } from "../../../../application/database/dao/mapReadDao";
import { mapConnections, mapEntities, mapRevisions, taskIssueSources, users } from "../../schema";
import type { Database } from "../../client";

const HISTORY_PAGE_SIZE = 10;

export async function readMapHistory(database: Database, { mapId, itemId, cursor }: { mapId: string; itemId: string; cursor?: number }) {
  const filter = and(eq(mapRevisions.mapId, mapId), eq(mapRevisions.itemId, itemId), cursor ? lt(mapRevisions.number, cursor) : undefined);
  const rows = await database.select({ revision: mapRevisions, authorName: users.name, issueNumber: taskIssueSources.issueNumber }).from(mapRevisions).leftJoin(users, eq(users.id, mapRevisions.authorUserId)).leftJoin(taskIssueSources, eq(taskIssueSources.taskId, mapRevisions.taskId)).where(filter).orderBy(desc(mapRevisions.number)).limit(HISTORY_PAGE_SIZE + 1);
  const items = rows.slice(0, HISTORY_PAGE_SIZE).map(toItem);
  return { items, nextCursor: rows.length > HISTORY_PAGE_SIZE ? items[HISTORY_PAGE_SIZE - 1]!.number : null, found: true };
}

export async function mapItemExists(database: Database, mapId: string, itemId: string) {
  const [entity] = await database.select({ id: mapEntities.id }).from(mapEntities).where(and(eq(mapEntities.mapId, mapId), eq(mapEntities.id, itemId))).limit(1);
  const [connection] = await database.select({ id: mapConnections.id }).from(mapConnections).where(and(eq(mapConnections.mapId, mapId), eq(mapConnections.id, itemId))).limit(1);
  return Boolean(entity || connection);
}

function toItem({ revision, authorName, issueNumber }: { revision: typeof mapRevisions.$inferSelect; authorName: string | null; issueNumber: number | null }): MapRevisionItem {
  const { number, itemKind, itemId, action, before, after, createdAt } = revision;
  const issue = revision.taskId && issueNumber !== null ? { taskId: revision.taskId, issueNumber } : null;
  return { number, itemKind, itemId, action, before, after, authorName, issue, createdAt } as MapRevisionItem;
}
