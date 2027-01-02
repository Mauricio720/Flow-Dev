import type { Operation } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";
import type { MapSnapshot } from "../../application-map/mapTypes";
import { mapCitations } from "./boundOperations";
import { leavesMapUntouched } from "./proposalEffect";

export type CarriedDecision = { decision: "accepted" | "rejected" | "unchanged" | null; operations: Operation[] };
export type KeepDecisionInput = { previous: CarriedDecision; next: Operation[]; references: ReadReference[]; snapshot: MapSnapshot };

export function keepsDecision(input: KeepDecisionInput) {
  const { previous, next, references, snapshot } = input;
  if (!previous.decision) return false;
  if (previous.decision === "rejected") return sameOperations(previous.operations, next, references);
  return leavesMapUntouched({ operations: next, references, snapshot });
}

function sameOperations(left: Operation[], right: Operation[], references: ReadReference[]) {
  return JSON.stringify(comparable(left, references)) === JSON.stringify(comparable(right, references));
}

function comparable(operations: Operation[], references: ReadReference[]) {
  const ids = new Map(references.map((reference) => [reference.alias, reference.id]));
  const invented = new Map(operations.flatMap((operation) => operation.op === "create_entity" && !ids.has(operation.ref) ? [[operation.ref, `novo:${operation.fields.type}:${operation.fields.name}`] as const] : []));
  const nameOf = (alias: string) => ids.get(alias) ?? invented.get(alias) ?? alias;
  return operations.map((operation) => JSON.stringify(sortedKeys(withoutInventedRef(mapCitations(operation, nameOf), nameOf)))).sort();
}

function withoutInventedRef(operation: Operation, nameOf: (alias: string) => string) {
  if (operation.op === "create_connection") return { ...operation, ref: "" };
  return operation.op === "create_entity" ? { ...operation, ref: nameOf(operation.ref) } : operation;
}

function sortedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedKeys);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => [key, sortedKeys(item)]));
}
