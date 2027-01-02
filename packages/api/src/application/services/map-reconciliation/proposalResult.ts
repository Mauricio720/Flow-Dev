import type { Operation } from "../../application-map/mapOperations";
import { snapshotReferences } from "../../application-map/snapshotReferences";
import { bindOperations } from "./boundOperations";
import { leavesMapUntouched } from "./proposalEffect";
import type { ProposalTarget, ScopeProposalsInput, ScopedProposal } from "./proposalScope";
import { proposalState, staysPlanned } from "./proposalState";
import { applyProposalState, asUpdate } from "./proposalStateOperations";

type ResultInput = { target: ProposalTarget; outcome: ScopedProposal["outcome"]; operations: Operation[]; context: ScopeProposalsInput };

export function proposalResult({ target, outcome, operations, context }: ResultInput) {
  const linked = operations.map((operation) => asUpdate(operation, target.alias));
  const entity = context.snapshot.entities.find((item) => target.kind === "entity" && item.id === target.id);
  if (outcome !== "removed" && staysPlanned({ entity, outcome, operations })) return { outcome: "unchanged" as const, operations: [], ignored: linked.filter((operation) => changesMap([operation], context)) };
  if (removesTarget({ target, operations, context })) return { outcome: "removed" as const, operations, ignored: [] };
  if (outcome === "removed") return null;
  const applied = outcome === "unchanged" ? linked : appliedOperations({ target, outcome, operations, context });
  if (!changesMap(applied, context)) return { outcome: "unchanged" as const, operations: [], ignored: [] };
  return { outcome: outcome === "unchanged" ? "changed" as const : outcome, operations, ignored: [] };
}

function removesTarget({ target, operations, context }: Omit<ResultInput, "outcome">) {
  const idOf = (alias: string) => context.references.find((reference) => reference.alias === alias)?.id;
  return operations.some((operation) => operation.op === "remove" && idOf(operation.target) === target.id);
}

function appliedOperations({ target, outcome, operations, context }: ResultInput) {
  const state = proposalState({ target, outcome, operations, snapshot: context.snapshot, existingFiles: context.existingFiles });
  return applyProposalState({ target: target.alias, linkId: target.linkId, explanation: "", outcome, operations, state }, context);
}

function changesMap(operations: Operation[], { references, snapshot }: ScopeProposalsInput) {
  const bound = bindOperations(operations, references);
  return !leavesMapUntouched({ operations: bound, references: snapshotReferences(snapshot), snapshot });
}
