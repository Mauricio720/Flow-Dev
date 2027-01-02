import type { Operation } from "../../application-map/mapOperations";
import { outsideNote } from "./proposalNotes";
import type { ProposalTarget, ScopeProposalsInput } from "./proposalScope";
import { operationScope, type OperationScope } from "./proposalOperationScope";

export type OwnedOperations = { operations: Operation[]; keys: Set<string> };
type Citation = { entryAlias: string; operation: Operation };

export function distributeOperations(input: ScopeProposalsInput) {
  const scope = operationScope(input);
  const owned = new Map<string, OwnedOperations>();
  const notes = new Set<string>();
  for (const entry of input.report.targets) {
    for (const operation of entry.operations) {
      const owner = acceptedOwner({ entryAlias: entry.target, operation }, scope);
      if (owner) addOperation(owned, { owner, operation }, scope);
      else notes.add(outsideNote({ entryAlias: entry.target, operation }, scope));
    }
  }
  return { owned, notes: [...notes], scope };
}

function acceptedOwner(citation: Citation, scope: OperationScope) {
  const owner = scope.ownerOf(citation.operation);
  if (!owner || !scope.isBeingProposed(owner)) return null;
  if (citation.entryAlias === owner.alias) return owner;
  const cites = scope.allTargets.find((target) => target.alias === citation.entryAlias && target.kind === "entity");
  return cites && scope.endsOf(citation.operation).includes(cites.id) ? owner : null;
}

function addOperation(owned: Map<string, OwnedOperations>, citation: { owner: ProposalTarget; operation: Operation }, scope: OperationScope) {
  const current = owned.get(citation.owner.alias) ?? { operations: [], keys: new Set<string>() };
  owned.set(citation.owner.alias, current);
  const key = scope.keyOf(citation.operation);
  if (current.keys.has(key)) return;
  current.keys.add(key);
  current.operations.push(citation.operation);
}
