import type { Block, Unit } from "./experienceContract";

export function unitsOf(unitsById: Map<string, Unit>, ids: string[]) {
  return [...new Set(ids)].flatMap((id) => unitsById.get(id) ?? []);
}

function nestedUnitIds(block: Block) {
  if (block.type === "flow") return block.nodes.flatMap((node) => node.unitIds);
  if (block.type === "comparison") return block.scenarios.flatMap((scenario) => scenario.unitIds);
  if (block.type !== "simulation") return [];
  return [...block.rules.flatMap((rule) => [...rule.unitIds, ...rule.outcome.unitIds]), ...block.fallback.unitIds];
}

export function ownUnitIds(block: Block) {
  const nested = new Set(nestedUnitIds(block));
  return block.unitIds.filter((id) => !nested.has(id));
}
