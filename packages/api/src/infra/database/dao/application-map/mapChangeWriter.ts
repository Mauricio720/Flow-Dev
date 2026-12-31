import { and, eq } from "drizzle-orm";
import { mapConnections, mapEntities } from "../../schema";
import type { Database } from "../../client";
import type { PlannedChange } from "../../../../application/application-map/planMapChanges";

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type WriteScope = { mapId: string; now: Date };

export async function writeChanges(tx: Tx, changes: PlannedChange[], scope: WriteScope) {
  for (const change of changes) await writeChange(tx, change, scope);
}

async function writeChange(tx: Tx, change: PlannedChange, scope: WriteScope) {
  if (change.kind === "entity") return writeEntity(tx, change, scope);
  return writeConnection(tx, change, scope);
}

async function writeEntity(tx: Tx, change: PlannedChange, { mapId, now }: WriteScope) {
  if (change.action === "removed") return tx.update(mapEntities).set({ removedAt: now, version: (change.before?.version ?? 0) + 1 }).where(and(eq(mapEntities.mapId, mapId), eq(mapEntities.id, change.id)));
  const row = change.after as typeof mapEntities.$inferInsert;
  await tx.insert(mapEntities).values({ id: row.id, mapId, parentId: row.parentId, type: row.type, name: row.name, technology: row.technology, responsibility: row.responsibility, state: row.state, codeRefs: row.codeRefs, version: row.version, removedAt: row.removedAt }).onConflictDoUpdate({ target: mapEntities.id, set: { parentId: row.parentId, type: row.type, name: row.name, technology: row.technology, responsibility: row.responsibility, state: row.state, codeRefs: row.codeRefs, version: row.version, removedAt: row.removedAt } });
}

async function writeConnection(tx: Tx, change: PlannedChange, { mapId, now }: WriteScope) {
  if (change.action === "removed") return tx.update(mapConnections).set({ removedAt: now, version: (change.before?.version ?? 0) + 1 }).where(and(eq(mapConnections.mapId, mapId), eq(mapConnections.id, change.id)));
  const row = change.after as typeof mapConnections.$inferInsert;
  await tx.insert(mapConnections).values({ id: row.id, mapId, sourceId: row.sourceId, targetId: row.targetId, type: row.type, direction: row.direction, protocol: row.protocol, evidence: row.evidence, version: row.version, removedAt: row.removedAt }).onConflictDoUpdate({ target: mapConnections.id, set: { sourceId: row.sourceId, targetId: row.targetId, type: row.type, direction: row.direction, protocol: row.protocol, evidence: row.evidence, version: row.version, removedAt: row.removedAt } });
}
