import type { Operation } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { MapProposalReport } from "../../map-reconciliation/mapProposalReport";
import { proposalState } from "./proposalState";
import { distributeOperations, type OwnedOperations } from "./proposalOwnership";
import { hollowRemovalNote, unbuiltNote } from "./proposalNotes";
import { proposalResult } from "./proposalResult";

export type ProposalTarget = { alias: string; kind: "entity" | "connection"; id: string; linkId: string; operation: string; intent: string };
export type ScopedProposal = { target: string; linkId: string; outcome: MapProposalReport["targets"][number]["outcome"]; explanation: string; operations: Operation[]; state: "planned" | "identified" | "inferred" | null };
export type ScopeProposalsInput = { targets: ProposalTarget[]; allTargets?: ProposalTarget[]; report: MapProposalReport; references: ReadReference[]; snapshot: MapSnapshot; existingFiles: string[] };
export const MISSING_TARGET_REASON = "A proposta não incluiu este alvo.";
export const HOLLOW_REMOVAL_REASON = "A proposta informou remoção sem remover o alvo.";
const UNBUILT_EXPLANATION = "A entidade continua planejada e não foi construída.";
type ReportEntry = MapProposalReport["targets"][number];
type ReportedTarget = { target: ProposalTarget; entry: ReportEntry; owned: OwnedOperations | undefined };

export function scopeProposals(input: ScopeProposalsInput) {
  const proposals: ScopedProposal[] = [];
  const missingLinkIds: string[] = [];
  const distributed = distributeOperations(input);
  const unbuiltNotes: string[] = [];
  const hollow: ProposalTarget[] = [];
  for (const target of input.targets) {
    const entry = input.report.targets.find((item) => item.target === target.alias);
    if (entry) {
      const reported = reportedProposal(input, { target, entry, owned: distributed.owned.get(target.alias) });
      if (!reported) hollow.push(target);
      else proposals.push(reported.proposal);
      unbuiltNotes.push(...(reported?.ignored ?? []).map((operation) => unbuiltNote(operation, { alias: target.alias, scope: distributed.scope })));
    }
    else if (isUnbuiltPlanned(input.snapshot, target)) proposals.push({ target: target.alias, linkId: target.linkId, outcome: "unchanged", explanation: UNBUILT_EXPLANATION, operations: [], state: "planned" });
    else missingLinkIds.push(target.linkId);
  }
  const hollowNotes = hollow.map((target) => hollowRemovalNote(target.alias, distributed.scope));
  const notes = [...input.report.notes, ...distributed.notes, ...unbuiltNotes, ...hollowNotes, ...unknownTargetNotes(input.report, input.targets)];
  return { proposals, notes, missingLinkIds, hollowLinkIds: hollow.map((target) => target.linkId) };
}

function reportedProposal(input: ScopeProposalsInput, { target, entry, owned }: ReportedTarget) {
  const kept = (owned?.operations ?? []).map((operation) => keepExistingFiles(operation, input.existingFiles));
  const result = proposalResult({ target, outcome: entry.outcome, operations: kept, context: input });
  if (!result) return null;
  const { outcome, operations, ignored } = result;
  const state = proposalState({ target, operations, snapshot: input.snapshot, existingFiles: input.existingFiles, outcome });
  const proposal: ScopedProposal = { target: target.alias, linkId: target.linkId, outcome, explanation: entry.explanation, operations, state };
  return { proposal, ignored };
}

function keepExistingFiles(operation: Operation, existingFiles: string[]): Operation {
  if (operation.op === "create_entity") return { ...operation, fields: { ...operation.fields, codeRefs: operation.fields.codeRefs.filter((reference) => existingFiles.includes(reference.path)) } };
  if (operation.op === "update_entity" && operation.set.codeRefs) return { ...operation, set: { ...operation.set, codeRefs: operation.set.codeRefs.filter((reference) => existingFiles.includes(reference.path)) } };
  return operation;
}

function isUnbuiltPlanned(snapshot: MapSnapshot, target: ProposalTarget) {
  return target.operation === "create" && target.kind === "entity" && snapshot.entities.some((entity) => entity.id === target.id && entity.state === "planned");
}

function unknownTargetNotes(report: MapProposalReport, targets: ProposalTarget[]) {
  return report.targets.filter((item) => !targets.some((target) => target.alias === item.target)).map((item) => `O alvo ${item.target} não existe nesta sessão e foi registrado como observação.`);
}
