import type { Block } from "./experienceContent";
import type { Module } from "./contract/module";
import type { Pane } from "./contract/unit";

function base(block: Block) {
  return { id: block.id, questionId: null, title: block.title, unitIds: block.unitIds, emphasis: "standard" as const, depth: block.depth === "technical" ? "detail" as const : "essential" as const };
}

export function convertLegacyBlock(block: Block): Module {
  if (block.type === "text") return { ...base(block), type: "text", body: block.body };
  if (block.type === "table") return { ...base(block), type: "table", columns: block.columns, rows: block.rows.map((cells) => ({ cells: cells.map((text) => ({ text, stateUnitId: null })), unitIds: block.unitIds })) };
  if (block.type === "flow") return { ...base(block), type: "journey", variant: "process", steps: block.nodes.map((node) => ({ ...node, sense: "source" as const })), edges: block.edges, scenarios: [] };
  if (block.type === "simulation") return { ...base(block), type: "simulation", mapId: null, match: "first", conditions: block.conditions.map((condition) => ({ ...condition, multiple: false })), rules: block.rules.map((rule) => ({ ...rule, outcome: { ...rule.outcome, highlights: [] } })), fallback: { ...block.fallback, highlights: [] } };
  if (block.type === "comparison") return { ...base(block), type: "comparison", axis: block.scenarios.some((scenario) => scenario.verdict !== "neutral") ? "right_wrong" : "alternatives", panes: block.scenarios.map((scenario) => ({ ...scenario, code: scenario.code ? { ...scenario.code, lines: scenario.code.lines.map((line) => ({ ...line, change: null })) } : null })) as [Pane, Pane], aspects: [] };
  return { ...base(block), type: "illustration", key: block.key, purpose: block.purpose, scene: block.scene, analogy: [] };
}
