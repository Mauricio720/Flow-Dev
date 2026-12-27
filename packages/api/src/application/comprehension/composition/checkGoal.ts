import { goalSchema, type Goal } from "../contract/steps";
import type { UnitV2 } from "../contract/unit";

const MISSING_GOAL = "O objetivo precisa da frase em `goal.statement`, com as afirmações que a sustentam.";
const UNKNOWN_UNIT = "O objetivo cita uma afirmação que não existe.";

export function checkGoal(value: unknown, units: UnitV2[]): { goal: Goal | null; refusals: string[] } {
  const parsed = goalSchema.safeParse(value);
  if (!parsed.success) return { goal: null, refusals: [MISSING_GOAL] };
  const ids = new Set(units.map((unit) => unit.id));
  const cited = Object.values(parsed.data).flatMap((claim) => claim?.unitIds ?? []);
  return cited.every((id) => ids.has(id)) ? { goal: parsed.data, refusals: [] } : { goal: null, refusals: [UNKNOWN_UNIT] };
}
