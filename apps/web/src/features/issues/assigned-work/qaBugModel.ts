import type { QaBugBrief } from "./qaContract";

const IMPACT_LABELS = new Map([
  ["blocks-completion", "Impede concluir"],
  ["data-loss", "Perda de dados"],
  ["trust-damage", "Abala a confiança"],
  ["friction", "Atrito"],
  ["cosmetic", "Cosmético"],
]);
const STATUS_LABELS = new Map([
  ["open", "Aberto"],
  ["fixed", "Corrigido"],
  ["verified", "Verificado"],
  ["wont-fix", "Não será corrigido"],
  ["invalid", "Inválido"],
]);
const OPEN_STATUS = "open";

const normalized = (value: string | null) => (value ?? "").replace(/\s+/g, "").toLowerCase();
const labelOf = (labels: Map<string, string>, value: string | null) => (value === null ? null : labels.get(normalized(value)) ?? value);

export const impactLabel = (value: string | null): string | null => labelOf(IMPACT_LABELS, value);
export const statusLabel = (value: string | null): string | null => labelOf(STATUS_LABELS, value);
export const isOpenStatus = (value: string | null): boolean => normalized(value) === OPEN_STATUS;

export function impactCounts(bugs: QaBugBrief[]): { label: string; count: number }[] {
  const counts = new Map([...IMPACT_LABELS.values()].map((label) => [label, 0]));
  for (const bug of bugs) {
    const label = impactLabel(bug.impact);
    if (label !== null) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].filter(([, count]) => count > 0).map(([label, count]) => ({ label, count }));
}
