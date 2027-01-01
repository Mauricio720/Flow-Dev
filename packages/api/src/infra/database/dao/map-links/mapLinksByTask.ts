import { and, eq, inArray } from "drizzle-orm";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import { hasActiveItems } from "../../../../application/services/map-links/mapItemRules";
import { readMapSnapshot } from "../application-map/mapSnapshot";
import { taskMapLinks, tasks, users } from "../../schema";
import type { Database } from "../../client";

export async function readMapLinksByTask(database: Database, projectId: string, taskId: string) {
  const [snapshot, links] = await Promise.all([readMapSnapshot(database, projectId), database.select({ link: taskMapLinks }).from(taskMapLinks).innerJoin(tasks, eq(tasks.id, taskMapLinks.taskId)).where(and(eq(tasks.projectId, projectId), eq(taskMapLinks.taskId, taskId))).orderBy(taskMapLinks.createdAt, taskMapLinks.id)]);
  const entities = new Map((snapshot?.entities ?? []).map((entity) => [entity.id, entity]));
  const connections = new Map((snapshot?.connections ?? []).map((connection) => [connection.id, connection]));
  const authors = await authorNames(database, links.flatMap(({ link }) => [link.createdByUserId, link.updatedByUserId]));
  const items = links.map(({ link }) => {
    const entity = link.entityId ? entities.get(link.entityId) : null;
    const connection = link.connectionId ? connections.get(link.connectionId) : null;
    const parent = connection ? entities.get(connection.sourceId)?.parentId ?? null : entity?.parentId ?? null;
    const name = entity?.name ?? connectionLabel(connection ?? undefined, entities);
    return { ...link, createdByName: authors.get(link.createdByUserId) ?? null, updatedByName: authors.get(link.updatedByUserId) ?? null, itemState: entity?.state ?? null, itemName: name, itemType: entity?.type ?? connection?.type ?? null, itemRemoved: Boolean(entity?.removedAt ?? connection?.removedAt), levelId: parent };
  });
  return { items, mapHasItems: snapshot ? hasActiveItems(snapshot) : false };
}

async function authorNames(database: Database, userIds: string[]) {
  if (!userIds.length) return new Map<string, string | null>();
  const rows = await database.select({ id: users.id, displayName: users.displayName, name: users.name }).from(users).where(inArray(users.id, [...new Set(userIds)]));
  return new Map(rows.map((row) => [row.id, row.displayName ?? row.name]));
}

function connectionLabel(connection: MapSnapshot["connections"][number] | undefined, entities: Map<string, MapSnapshot["entities"][number]>) {
  if (!connection) return null;
  return `${entities.get(connection.sourceId)?.name ?? "Item removido"} → ${entities.get(connection.targetId)?.name ?? "Item removido"}`;
}
