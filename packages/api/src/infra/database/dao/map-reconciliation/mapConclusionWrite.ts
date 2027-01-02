import { eq } from "drizzle-orm";
import type { ConcludeMapReconciliation, MapProposalRecord, MapReconciliationConclusion } from "../../../../application/database/dao/mapReconciliationDao";
import { taskMapProposals, taskMapReconciliations, type projectMaps } from "../../schema";
import type { Tx } from "../application-map/mapChangeWriter";
import { readMapSnapshot } from "../application-map/mapSnapshot";
import { planConclusion } from "./mapConclusionPlan";
import { MapConclusionError } from "./mapConclusionErrors";
import { applyConclusion } from "./mapConclusionApply";
import { countDecisions } from "./mapConclusionSummary";

type Write = { input: ConcludeMapReconciliation; map: typeof projectMaps.$inferSelect; reconciliation: typeof taskMapReconciliations.$inferSelect; proposals: (typeof taskMapProposals.$inferSelect)[] };

export async function writeConclusion(tx: Tx, { input, map, reconciliation, proposals }: Write): Promise<MapReconciliationConclusion> {
  const snapshot = await readMapSnapshot(tx, input.projectId);
  if (!snapshot) throw new MapConclusionError("map_reconciliation_incomplete", "O mapa não está disponível.");
  const plan = planConclusion({ proposals: proposals.filter((proposal) => proposal.settledAt === null) as MapProposalRecord[], snapshot, at: input.at });
  if (plan.outdatedLinkIds.length) throw new MapConclusionError("map_proposal_outdated", "O mapa mudou desde a proposta.", plan.outdatedLinkIds);
  await applyConclusion(tx, { mapId: map.id, taskId: input.taskId, actorId: input.actorId, at: input.at, snapshot, revisionFrom: map.revisionNumber, changes: plan.changes, removals: plan.removalItems, projectId: input.projectId });
  const revisionTo = map.revisionNumber + plan.changes.length;
  await tx.update(taskMapProposals).set({ settledAt: input.at }).where(eq(taskMapProposals.reconciliationId, reconciliation.id));
  await tx.update(taskMapReconciliations).set({ state: "concluded", concludedBy: input.actorId, concludedAt: input.at, revisionFrom: map.revisionNumber, revisionTo, version: reconciliation.version + 1, updatedAt: input.at }).where(eq(taskMapReconciliations.id, reconciliation.id));
  const removed = plan.changes.filter((change) => change.action === "removed").length;
  return { revisionFrom: map.revisionNumber, revisionTo, applied: plan.changes.length, removed, decisions: countDecisions(proposals), alreadyConcluded: false };
}
