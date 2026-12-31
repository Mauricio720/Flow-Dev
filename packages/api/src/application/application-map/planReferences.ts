import type { ReadReference } from "./mapReferences";

export function referenceIndex(references: ReadReference[]) {
  return new Map(references.map((reference) => [reference.alias, reference]));
}

export function resolveTarget(target: string, refs: Map<string, ReadReference>, created: Map<string, string>) {
  if (created.has(target)) return created.get(target)!;
  return refs.get(target)?.id ?? null;
}

export function changedReference(target: string, refs: Map<string, ReadReference>, item: { id: string; version: number }) {
  const reference = refs.get(target);
  return reference?.id === item.id && reference.version !== item.version;
}
