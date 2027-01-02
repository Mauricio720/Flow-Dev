import type { MapProposalWrite } from "../../database/dao/mapReconciliationDao";
import { planMapChanges } from "../../application-map/planMapChanges";
import { snapshotReferences } from "../../application-map/snapshotReferences";
import type { ScopeProposalsInput } from "./proposalScope";

export const MAP_REFUSED_REASON = "O mapa recusa a mudança proposta para este alvo.";

export function splitRefused(proposals: MapProposalWrite[], context: Omit<ScopeProposalsInput, "report">) {
  const references = snapshotReferences(context.snapshot);
  const valid: MapProposalWrite[] = [];
  const refusedLinkIds: string[] = [];
  const refusedNotes: string[] = [];
  for (const proposal of proposals) {
    const [refusal] = planMapChanges({ snapshot: context.snapshot, references, operations: proposal.operations }).refused;
    if (!refusal) valid.push(proposal);
    else {
      refusedLinkIds.push(proposal.linkId);
      refusedNotes.push(`O mapa recusa a mudança proposta para "${refusal.label}": ${refusal.reason}`);
    }
  }
  return { valid, refusedLinkIds, refusedNotes };
}
