import type { MapProposalRecord } from "../../database/dao/mapReconciliationDao";
import type { ProposalHistory } from "./priorProposals";

export const REMOVED_FROM_MAP = "Removido do mapa";

export function waitsForNoClick(history: ProposalHistory, openLinkIds: string[]) {
  const proposed = openLinkIds.every((linkId) => history.current.some((proposal) => proposal.linkId === linkId));
  const pending = history.current.filter((proposal) => proposal.settledAt === null);
  return proposed && pending.every((proposal) => isRemovedFromMap(proposal) || wasKept(proposal, history.earlierNewestFirst));
}

function isRemovedFromMap(proposal: MapProposalRecord) {
  return proposal.decision === "unchanged" && proposal.decidedBy === null && proposal.decisionReason === REMOVED_FROM_MAP;
}

function wasKept(proposal: MapProposalRecord, earlier: MapProposalRecord[]) {
  if (proposal.decision === null) return false;
  return earlier.some((item) => item.linkId === proposal.linkId && item.decision === proposal.decision && item.decidedAt?.getTime() === proposal.decidedAt?.getTime());
}
