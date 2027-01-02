import type { Operation } from "../../application-map/mapOperations";
import type { ProposalTarget, ScopeProposalsInput } from "./proposalScope";

export type OperationScope = ReturnType<typeof operationScope>;

export function operationScope(input: ScopeProposalsInput) {
  const allTargets = input.allTargets ?? input.targets;
  const newEntities = new Map(input.report.targets.flatMap((entry) => entry.operations).flatMap((operation) => operation.op === "create_entity" && !allTargets.some((target) => target.alias === operation.ref) ? [[operation.ref, operation.fields.name] as const] : []));
  const idOf = (alias: string) => newEntities.has(alias) ? null : input.references.find((reference) => reference.alias === alias)?.id ?? null;
  const connectionOf = (id: string | null) => input.snapshot.connections.find((connection) => connection.id === id);
  const endsOf = (operation: Operation): (string | null)[] => {
    if (operation.op === "create_connection") return [idOf(operation.source), idOf(operation.target)];
    if (operation.op !== "update_connection" && operation.op !== "remove") return [];
    const connection = connectionOf(idOf(operation.target));
    return connection ? [connection.sourceId, connection.targetId] : [];
  };
  const context = { allTargets, idOf, endsOf, newEntities };
  return { ...context, snapshot: input.snapshot, ownerOf: (operation: Operation) => ownerOf(operation, context), isBeingProposed: (owner: ProposalTarget) => input.targets.some((target) => target.alias === owner.alias) && input.report.targets.some((entry) => entry.target === owner.alias), keyOf: (operation: Operation) => operationKey(operation, idOf) };
}

type OwnerContext = { allTargets: ProposalTarget[]; idOf: (alias: string) => string | null; endsOf: (operation: Operation) => (string | null)[]; newEntities: Map<string, string> };

function ownerOf(operation: Operation, context: OwnerContext) {
  if (operation.op === "restore") return null;
  if (operation.op === "create_entity") return context.allTargets.find((target) => target.kind === "entity" && target.alias === operation.ref) ?? null;
  if (operation.op === "create_connection") return context.endsOf(operation).includes(null) ? null : endpointOwner(operation, context);
  const direct = context.allTargets.find((target) => target.id === context.idOf(operation.target)) ?? null;
  if (operation.op === "update_entity") {
    if (operation.set.parentId && context.newEntities.has(operation.set.parentId)) return null;
    return direct?.kind === "entity" ? direct : null;
  }
  if (operation.op === "update_connection" && direct?.kind !== "connection") return endpointOwner(operation, context);
  return direct ?? endpointOwner(operation, context);
}

function endpointOwner(operation: Operation, context: OwnerContext) {
  const owners = context.endsOf(operation).map((id) => context.allTargets.find((target) => target.kind === "entity" && target.id === id));
  return owners.find((target) => target !== undefined) ?? null;
}

function operationKey(operation: Operation, idOf: (alias: string) => string | null) {
  const identity = (alias: string) => idOf(alias) ?? alias;
  if (operation.op === "create_entity") return JSON.stringify(operation);
  if (operation.op === "create_connection") return JSON.stringify([operation.op, identity(operation.source), identity(operation.target), operation.fields]);
  return JSON.stringify({ ...operation, target: identity(operation.target) });
}
