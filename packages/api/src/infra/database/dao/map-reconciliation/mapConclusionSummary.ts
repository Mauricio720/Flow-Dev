import { and, count, eq, gt, lte } from "drizzle-orm";
import type { MapReconciliationConclusion } from "../../../../application/database/dao/mapReconciliationDao";
import type { Tx } from "../application-map/mapChangeWriter";
import { mapRevisions, taskMapProposals, type taskMapReconciliations } from "../../schema";

export function countDecisions(proposals: { decision: string | null }[]) {
  const total = (decision: string) => proposals.filter((proposal) => proposal.decision === decision).length;
  return { accepted: total("accepted"), rejected: total("rejected"), unchanged: total("unchanged") };
}

export async function storedConclusion(tx: Tx, input: { reconciliation: typeof taskMapReconciliations.$inferSelect; mapId: string }): Promise<MapReconciliationConclusion> {
  const { id, revisionFrom } = input.reconciliation;
  const revisionTo = input.reconciliation.revisionTo ?? revisionFrom;
  const proposals = await tx.select({ decision: taskMapProposals.decision }).from(taskMapProposals).where(eq(taskMapProposals.reconciliationId, id));
  const generated = and(eq(mapRevisions.mapId, input.mapId), gt(mapRevisions.number, revisionFrom), lte(mapRevisions.number, revisionTo));
  const [removals] = await tx.select({ total: count() }).from(mapRevisions).where(and(generated, eq(mapRevisions.action, "removed")));
  return { revisionFrom, revisionTo, applied: revisionTo - revisionFrom, removed: removals!.total, decisions: countDecisions(proposals), alreadyConcluded: true };
}
