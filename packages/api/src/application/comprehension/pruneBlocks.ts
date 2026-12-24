import type { Block, Unit } from "./experienceContent";

const MAX_ILLUSTRATIONS = 2;

export function pruneBlocks(blocks: Block[], units: Unit[]) {
  return capIllustrations(retainSupported(blocks, units));
}

function capIllustrations(blocks: Block[]) {
  const extra = new Set(blocks.filter((block) => block.type === "illustration").slice(MAX_ILLUSTRATIONS));
  return blocks.filter((block) => !extra.has(block as Extract<Block, { type: "illustration" }>));
}

function retainSupported(blocks: Block[], units: Unit[]) {
  const unitIds = new Set(units.map((unit) => unit.id));
  return blocks.flatMap((block) => {
    const retained = block.unitIds.filter((id) => unitIds.has(id));
    if (!retained.length) return [];
    const result = { ...block, unitIds: retained } as Block;
    if (result.type === "flow") return pruneFlow(result, unitIds);
    if (result.type === "simulation") return pruneSimulation(result, unitIds);
    if (result.type === "comparison") return pruneComparison(result, unitIds);
    return [result];
  });
}

function pruneFlow(block: Extract<Block, { type: "flow" }>, ids: Set<string>): Block[] {
  const nodes = block.nodes.flatMap((node) => {
    const unitIds = node.unitIds.filter((id) => ids.has(id));
    return unitIds.length ? [{ ...node, unitIds }] : [];
  });
  if (!nodes.length) return [];
  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges = block.edges.filter((edge) => nodeIds.has(edge.from) && nodeIds.has(edge.to));
  return [{ ...block, nodes, edges }];
}

function pruneSimulation(block: Extract<Block, { type: "simulation" }>, ids: Set<string>): Block[] {
  const conditions = new Map(block.conditions.map((condition) => [condition.id, new Set(condition.options.map((option) => option.id))]));
  if (block.rules.some((rule) => rule.when.some((choice) => !conditions.get(choice.conditionId)?.has(choice.optionId)))) return [];
  const rules = block.rules.flatMap((rule) => {
    const unitIds = rule.unitIds.filter((id) => ids.has(id));
    const outcomeIds = rule.outcome.unitIds.filter((id) => ids.has(id));
    return unitIds.length && outcomeIds.length ? [{ ...rule, unitIds, outcome: { ...rule.outcome, unitIds: outcomeIds } }] : [];
  });
  const fallbackIds = block.fallback.unitIds.filter((id) => ids.has(id));
  return rules.length && fallbackIds.length ? [{ ...block, rules, fallback: { ...block.fallback, unitIds: fallbackIds } }] : [];
}

function pruneComparison(block: Extract<Block, { type: "comparison" }>, ids: Set<string>): Block[] {
  const scenarios = block.scenarios.map((scenario) => ({ ...scenario, unitIds: scenario.unitIds.filter((id) => ids.has(id)) }));
  return scenarios.every((scenario) => scenario.unitIds.length) ? [{ ...block, scenarios: scenarios as [typeof scenarios[0], typeof scenarios[1]] }] : [];
}
