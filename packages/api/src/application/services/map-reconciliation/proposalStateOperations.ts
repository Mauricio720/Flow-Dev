import type { Operation } from "../../application-map/mapOperations";
import type { EntityState, MapEntity } from "../../application-map/mapTypes";
import type { ScopeProposalsInput, ScopedProposal } from "./proposalScope";

type StateInput = { entity: MapEntity; owns: (alias: string) => boolean; state: EntityState; alias: string; existingFiles: string[] };
type EntityUpdate = Extract<Operation, { op: "update_entity" }>;

export function applyProposalState(proposal: ScopedProposal, context: Omit<ScopeProposalsInput, "report">): Operation[] {
  const target = context.targets.find((item) => item.linkId === proposal.linkId);
  const entity = context.snapshot.entities.find((item) => item.id === target?.id);
  const untouched = proposal.operations.length === 0 && proposal.outcome !== "created";
  if (!entity || proposal.state === null || untouched) return proposal.operations;
  const owns = (alias: string) => context.references.some((ref) => ref.alias === alias && ref.id === entity.id);
  if (proposal.operations.some((item) => item.op === "remove" && owns(item.target))) return proposal.operations;
  const operations = proposal.operations.map((operation) => asUpdate(operation, proposal.target));
  return withState(operations, { entity, owns, state: proposal.state, alias: proposal.target, existingFiles: context.existingFiles });
}

export function asUpdate(operation: Operation, alias: string): Operation {
  if (operation.op !== "create_entity" || operation.ref !== alias) return operation;
  const { codeRefs, ...fields } = operation.fields;
  const set = { ...fields, ...(codeRefs.length ? { codeRefs } : {}), ...(operation.parent ? { parentId: operation.parent } : {}) };
  return { op: "update_entity", target: alias, set, clear: [] };
}

function withState(operations: Operation[], input: StateInput): Operation[] {
  const isOwn = (operation: Operation): operation is EntityUpdate => operation.op === "update_entity" && input.owns(operation.target);
  const replacesFiles = operations.some((operation) => isOwn(operation) && (operation.set.codeRefs != null || operation.clear.includes("codeRefs")));
  const valid = input.entity.codeRefs.filter((ref) => input.existingFiles.includes(ref.path));
  const stale = !replacesFiles && valid.length !== input.entity.codeRefs.length;
  const patch = { state: input.state, ...(stale ? { codeRefs: valid } : {}) };
  if (operations.some(isOwn)) return operations.map((operation) => isOwn(operation) ? { ...operation, set: { ...operation.set, ...patch } } : operation);
  if (input.entity.state === input.state && !stale) return operations;
  return [...operations, { op: "update_entity", target: input.alias, set: patch, clear: [] }];
}
