const STATUS_ORDER = ["open", "fixed", "verified", "wont-fix", "invalid"];
const IMPACT_ORDER = ["blocks-completion", "data-loss", "trust-damage", "friction", "cosmetic"];

type OrderableBug = { id: string; impact: string | null; status: string | null };

function normalized(value: string | null): string {
  return (value ?? "").replace(/\s+/g, "").toLowerCase();
}

function rank(value: string | null, order: string[]): number {
  const index = order.indexOf(normalized(value));
  return index < 0 ? order.length : index;
}

export function orderQaBugs<T extends OrderableBug>(bugs: T[]): T[] {
  return [...bugs].sort((left, right) =>
    rank(left.status, STATUS_ORDER) - rank(right.status, STATUS_ORDER)
    || rank(left.impact, IMPACT_ORDER) - rank(right.impact, IMPACT_ORDER)
    || left.id.localeCompare(right.id),
  );
}
