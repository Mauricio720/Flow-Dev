import type { ParsedFixBatch } from "./reviewFixBatchParser";

export function orderFixBatches(batches: ParsedFixBatch[]): ParsedFixBatch[] | null {
  const byNumber = new Map(batches.map((batch) => [batch.number, batch]));
  if (batches.some((batch) => batch.dependsOn.some((number) => !byNumber.has(number)))) return null;
  const ordered: ParsedFixBatch[] = [];
  const completed = new Set<number>();
  while (ordered.length < batches.length) {
    const next = batches.find((batch) => !completed.has(batch.number) && batch.dependsOn.every((number) => completed.has(number)));
    if (!next) return null;
    ordered.push(next);
    completed.add(next.number);
  }
  return ordered.map((batch, index) => ({ ...batch, position: index + 1 }));
}
