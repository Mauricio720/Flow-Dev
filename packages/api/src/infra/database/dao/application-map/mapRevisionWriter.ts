import type { PlannedChange } from "../../../../application/application-map/planMapChanges";
import { eq } from "drizzle-orm";
import { mapRevisions, projectMaps } from "../../schema";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import type { Tx } from "./mapChangeWriter";

export async function insertRevisions(tx: Tx, input: { mapId: string; userId: string; requestId: string | null; taskId?: string | null; changes: PlannedChange[]; snapshot: MapSnapshot; start: number; now: Date }) {
  const applied = [];
  const names = new Map(input.snapshot.entities.map((entity) => [entity.id, entity.name]));
  for (const [index, change] of input.changes.entries()) {
    const revision = input.start + index + 1;
    await tx.insert(mapRevisions).values({ mapId: input.mapId, number: revision, itemKind: change.kind, itemId: change.id, action: change.action, before: change.before, after: revisionAfter(change, input.now), authorUserId: input.userId, requestId: input.requestId, taskId: input.taskId ?? null, createdAt: input.now });
    const entity = change.kind === "entity" ? change.after as import("../../../../application/application-map/mapTypes").MapEntity | null ?? change.before as import("../../../../application/application-map/mapTypes").MapEntity | null : null;
    const connection = change.kind === "connection" ? change.after ?? change.before : null;
    const label = entity?.name ?? (connection && "sourceId" in connection ? `${names.get(connection.sourceId) ?? connection.sourceId} → ${names.get(connection.targetId) ?? connection.targetId}` : change.id);
    applied.push({ revision, action: change.action, itemKind: change.kind, itemId: change.id, label });
  }
  await tx.update(projectMaps).set({ revisionNumber: input.start + input.changes.length }).where(eq(projectMaps.id, input.mapId));
  return applied;
}

function revisionAfter(change: PlannedChange, now: Date) {
  if (change.action === "removed" && change.after) return { ...change.after, removedAt: now.toISOString() };
  return change.after;
}
