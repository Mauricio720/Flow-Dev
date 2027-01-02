import type { MapProposalRecord } from "../../database/dao/mapReconciliationDao";

export type ProposalHistory = { current: MapProposalRecord[]; earlierNewestFirst: MapProposalRecord[] };

export function priorProposals(history: ProposalHistory) {
  const earlier = firstByLink(history.earlierNewestFirst.filter(hasContent));
  const own = firstByLink(history.current.filter(hasContent));
  return [...new Map([...earlier, ...own]).values()];
}

export function carryableProposals(history: ProposalHistory) {
  const proposed = new Set(history.current.filter((proposal) => proposal.outcome !== null).map((proposal) => proposal.linkId));
  return priorProposals(history).filter((proposal) => !proposed.has(proposal.linkId));
}

function hasContent(proposal: MapProposalRecord) {
  return proposal.outcome !== null || proposal.decision !== null;
}

function firstByLink(proposals: MapProposalRecord[]) {
  const found = new Map<string, MapProposalRecord>();
  for (const proposal of proposals) if (!found.has(proposal.linkId)) found.set(proposal.linkId, proposal);
  return found;
}
