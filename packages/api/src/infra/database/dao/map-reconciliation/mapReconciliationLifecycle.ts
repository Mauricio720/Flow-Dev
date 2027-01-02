import { and, eq, isNull, sql } from "drizzle-orm";
import type { MapReconciliationDao } from "../../../../application/database/dao/mapReconciliationDao";
import { REMOVED_FROM_MAP } from "../../../../application/services/map-reconciliation/keptDecisions";
import type { Database } from "../../client";
import { taskMapProposals, taskMapReconciliations } from "../../schema";

export async function decideRemovedMapTargets(database: Database, input: Parameters<MapReconciliationDao["decideRemovedTargets"]>[0]) {
  if (!input.linkIds.length) return;
  const decided = { outcome: "unchanged", operations: [], itemVersions: {}, removal: null, explanation: REMOVED_FROM_MAP, decision: "unchanged", decisionReason: REMOVED_FROM_MAP, decidedBy: null, decidedAt: input.at };
  await database.insert(taskMapProposals).values(input.linkIds.map((linkId) => ({ ...decided, reconciliationId: input.reconciliationId, linkId }))).onConflictDoUpdate({ target: [taskMapProposals.reconciliationId, taskMapProposals.linkId], set: { ...decided, version: sql`${taskMapProposals.version} + 1` }, setWhere: isNull(taskMapProposals.decision) });
}

export async function reopenMapReconciliation(database: Database, reconciliationId: string) {
  await database.update(taskMapReconciliations).set({ state: "open", concludedBy: null, concludedAt: null, revisionTo: null, version: sql`${taskMapReconciliations.version} + 1`, updatedAt: new Date() }).where(and(eq(taskMapReconciliations.id, reconciliationId), eq(taskMapReconciliations.state, "concluded")));
}
