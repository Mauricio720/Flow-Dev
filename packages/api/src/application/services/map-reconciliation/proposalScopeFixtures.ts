import type { Operation } from "../../application-map/mapOperations";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { ProposalTarget, ScopeProposalsInput } from "./proposalScope";

const names = ["API", "Banco", "Fila", "Cache"];
const entities: MapSnapshot["entities"] = names.map((name, index) => ({ id: `entity-${index + 1}`, parentId: null, type: "backend", name, technology: null, responsibility: null, state: "identified", codeRefs: [], version: 1, removedAt: null }));
const snapshot: MapSnapshot = { revision: 1, layout: 1, entities, connections: [{ id: "connection-1", sourceId: "entity-1", targetId: "entity-2", type: "writes", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: null }], positions: [] };
const allTargets: ProposalTarget[] = [1, 2].map((number) => ({ alias: `t${number}`, kind: "entity", id: `entity-${number}`, linkId: `link-${number}`, operation: "change", intent: "Ajustar" }));
const references = [
  ...entities.map((entity, index) => ({ alias: `e${index + 1}`, kind: "entity" as const, id: entity.id, version: 1 })),
  { alias: "c1", kind: "connection" as const, id: "connection-1", version: 1 },
  ...allTargets.map((target) => ({ alias: target.alias, kind: target.kind, id: target.id, version: 1 })),
  { alias: "t3", kind: "connection" as const, id: "connection-1", version: 1 },
];

export const world = { targets: allTargets, allTargets, references, snapshot, existingFiles: [] as string[] };

export function connection(source: string, target: string): Operation {
  return { op: "create_connection", ref: "n9", source, target, fields: { type: "calls", direction: "forward", protocol: null, evidence: null } };
}

export function report(operations: Record<string, Operation[]>, outcome: "changed" | "unchanged" = "changed"): ScopeProposalsInput["report"] {
  return { notes: [], targets: Object.entries(operations).map(([target, list]) => ({ target, outcome, explanation: "Verificado", operations: list })) };
}

export function operationsOf(result: { proposals: { target: string; operations: Operation[] }[] }, alias: string) {
  return result.proposals.find((proposal) => proposal.target === alias)?.operations ?? [];
}
