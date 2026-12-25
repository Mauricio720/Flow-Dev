import type { ModuleOf } from "./moduleContract";

type Simulation = ModuleOf<"simulation">;
export type Outcome = NonNullable<Simulation["fallback"]>;
export type Selection = Record<string, string[]>;
export type Decision = { outcome: Outcome; ruleId: string | null; unitIds: string[] };

export function initialSelection(module: Simulation): Selection {
  return Object.fromEntries(module.conditions.map((condition) => [condition.id, condition.multiple ? [] : [condition.options[0]!.id]]));
}

const decision = (outcome: Outcome, ruleId: string | null, unitIds: string[] = []): Decision => ({ outcome, ruleId, unitIds: [...new Set([...unitIds, ...outcome.unitIds])] });

export function decideOutcomes(module: Simulation, selection: Selection) {
  const matched = module.rules.filter((rule) => rule.when.every((when) => selection[when.conditionId]?.includes(when.optionId)));
  const applied = module.match === "first" ? matched.slice(0, 1) : matched;
  const byRule = applied.map((rule) => decision(rule.outcome, rule.id, rule.unitIds));
  const outcomes = byRule.length || !module.fallback ? byRule : [decision(module.fallback, null)];
  return { outcomes, highlights: [...new Set(outcomes.flatMap((item) => item.outcome.highlights))] };
}

export function outcomeChanges(current: Decision[], previous: Decision[]) {
  const ids = (list: Decision[]) => new Set(list.map((item) => item.ruleId));
  const before = ids(previous);
  const after = ids(current);
  return { entered: current.filter((item) => !before.has(item.ruleId)), left: previous.filter((item) => !after.has(item.ruleId)) };
}
