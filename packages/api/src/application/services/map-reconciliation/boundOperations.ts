import type { Operation } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";

export function bindOperations(operations: Operation[], references: ReadReference[]) {
  const ids = new Map(references.map((reference) => [reference.alias, reference.id]));
  return operations.map((operation) => mapCitations(operation, (alias) => ids.get(alias) ?? alias));
}

export function citedVersions(operations: Operation[], references: ReadReference[], targetAlias?: string) {
  const cited = new Set(targetAlias ? [targetAlias] : []);
  for (const operation of operations) citationsOf(operation).forEach((alias) => cited.add(alias));
  return Object.fromEntries(references.filter((reference) => cited.has(reference.alias)).map((reference) => [reference.id, reference.version]));
}

export function unbindOperations(operations: Operation[], input: { aliases: Map<string, string>; itemIds: Set<string> }) {
  const speakable = operations.filter((operation) => citationsOf(operation).every((id) => input.aliases.has(id) || !input.itemIds.has(id)));
  return speakable.map((operation) => mapCitations(operation, (id) => input.aliases.get(id) ?? id));
}

function citationsOf(operation: Operation) {
  const cited: string[] = [];
  mapCitations(operation, (alias) => {
    cited.push(alias);
    return alias;
  });
  return cited;
}

export function mapCitations(operation: Operation, translate: (alias: string) => string): Operation {
  if (operation.op === "create_entity") return { ...operation, parent: operation.parent === null ? null : translate(operation.parent) };
  if (operation.op === "create_connection") return { ...operation, source: translate(operation.source), target: translate(operation.target) };
  if (operation.op !== "update_entity") return { ...operation, target: translate(operation.target) };
  const set = operation.set.parentId ? { ...operation.set, parentId: translate(operation.set.parentId) } : operation.set;
  return { ...operation, target: translate(operation.target), set };
}
