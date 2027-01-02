import type { MapProposalRecord, MapProposalWrite, MapReconciliationDao } from "../../database/dao/mapReconciliationDao";
import type { MapProposalReport } from "../../map-reconciliation/mapProposalReport";
import { snapshotReferences } from "../../application-map/snapshotReferences";
import { HOLLOW_REMOVAL_REASON, MISSING_TARGET_REASON, scopeProposals, type ScopedProposal, type ScopeProposalsInput } from "./proposalScope";
import { keepsDecision } from "./decisionCarryOver";
import { applyProposalState } from "./proposalStateOperations";
import { bindOperations, citedVersions } from "./boundOperations";
import { MAP_REFUSED_REASON, splitRefused } from "./mapRefusedProposals";

export type MapProposalSettlementInput = { runId: string; reconciliationId: string; report: MapProposalReport; context: Omit<ScopeProposalsInput, "report">; previous: MapProposalRecord[]; dao: Pick<MapReconciliationDao, "saveProposals"> };

export async function settleMapProposal(input: MapProposalSettlementInput) {
  const scoped = scopeProposals({ ...input.context, report: input.report });
  const written = scoped.proposals.map((proposal) => toProposalWrite(proposal, input.previous, input.context));
  const { valid, refusedLinkIds, refusedNotes } = splitRefused(written, input.context);
  const missingLinkIds = [...scoped.missingLinkIds, ...scoped.hollowLinkIds, ...refusedLinkIds];
  const missingReason = unwrittenReason(scoped);
  const saved = await input.dao.saveProposals({ reconciliationId: input.reconciliationId, runId: input.runId, notes: [...scoped.notes, ...refusedNotes].join("\n"), proposals: valid, missingLinkIds, missingReason });
  const kept = valid.reduce((count, proposal) => count + proposal.operations.length, 0);
  return { saved, missing: missingLinkIds.length > 0, reason: missingLinkIds.length ? missingReason : null, kept, discarded: reportOperationCount(input.report) - kept };
}

function unwrittenReason({ missingLinkIds, hollowLinkIds }: ReturnType<typeof scopeProposals>) {
  if (missingLinkIds.length) return MISSING_TARGET_REASON;
  return hollowLinkIds.length ? HOLLOW_REMOVAL_REASON : MAP_REFUSED_REASON;
}

export function reportOperationCount(report: MapProposalReport) {
  return report.targets.reduce((count, target) => count + target.operations.length, 0);
}

function toProposalWrite(proposal: ScopedProposal, previous: MapProposalRecord[], context: Omit<ScopeProposalsInput, "report">): MapProposalWrite {
  const patched = applyProposalState(proposal, context);
  const operations = bindOperations(patched, context.references);
  const target = context.targets.find((item) => item.linkId === proposal.linkId);
  const itemVersions = citedVersions(patched, context.references, target?.alias);
  const write = { linkId: proposal.linkId, outcome: proposal.outcome, operations, itemVersions, explanation: proposal.explanation };
  const old = previous.find((item) => item.linkId === proposal.linkId);
  const keep = old ? keepsDecision({ previous: { decision: old.decision as "accepted" | "rejected" | "unchanged" | null, operations: old.operations }, next: operations, references: snapshotReferences(context.snapshot), snapshot: context.snapshot }) : false;
  if (!old || !keep) return { ...write, decision: null, decisionReason: null, decidedBy: null, decidedAt: null };
  return { ...write, decision: old.decision, decisionReason: old.decisionReason, decidedBy: old.decidedBy, decidedAt: old.decidedAt };
}
