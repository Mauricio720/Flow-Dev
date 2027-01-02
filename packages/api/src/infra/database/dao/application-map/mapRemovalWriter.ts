import { and, eq, isNull } from "drizzle-orm";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import { removalSet, type RemovalList } from "../../../../application/application-map/removalSet";
import { mapConnections, mapEntities, mapRevisions } from "../../schema";
import type { Tx, WriteScope } from "./mapChangeWriter";

export function makeRemovalList(snapshot: MapSnapshot, entityIds: string[]): RemovalList {
  return removalSet(snapshot, entityIds);
}

export async function removeListedItems(tx: Tx, items: RemovalList["items"], { mapId, now }: WriteScope) {
  for (const item of items) {
    const table = item.kind === "entity" ? mapEntities : mapConnections;
    await tx.update(table).set({ removedAt: now, version: item.version + 1 }).where(and(eq(table.mapId, mapId), eq(table.id, item.id), isNull(table.removedAt)));
  }
}

type RemovalRevision = { mapId: string; number: number; item: RemovalList["items"][number]; snapshot: MapSnapshot; actorId: string; requestId: string | null; taskId?: string | null; now: Date };

export async function insertRemovalRevision(tx: Tx, input: RemovalRevision) {
  const rows = input.item.kind === "entity" ? input.snapshot.entities : input.snapshot.connections;
  const item = rows.find((row) => row.id === input.item.id);
  if (!item) return;
  const after = { ...item, removedAt: input.now.toISOString(), version: item.version + 1 };
  await tx.insert(mapRevisions).values({ mapId: input.mapId, number: input.number, itemKind: input.item.kind, itemId: input.item.id, action: "removed", before: item, after, authorUserId: input.actorId, requestId: input.requestId, taskId: input.taskId ?? null, createdAt: input.now });
}
