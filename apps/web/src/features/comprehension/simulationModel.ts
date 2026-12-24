import type { SimulationBlockData } from "./experienceContract";

export type Selection = Record<string, string>;

export function initialSelection(block: SimulationBlockData): Selection {
  return Object.fromEntries(block.conditions.map((condition) => [condition.id, condition.options[0]!.id]));
}

export function decideOutcome(block: SimulationBlockData, selection: Selection) {
  const rule = block.rules.find((candidate) => candidate.when.every((condition) => selection[condition.conditionId] === condition.optionId));
  if (!rule) return { outcome: block.fallback, ruleId: null, unitIds: block.fallback.unitIds };
  return { outcome: rule.outcome, ruleId: rule.id, unitIds: [...new Set([...rule.unitIds, ...rule.outcome.unitIds])] };
}
