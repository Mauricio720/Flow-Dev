import type { Module } from "../contract/module";
import type { Section } from "../contract/content";

export function checkSimulationLinks(module: Extract<Module, { type: "simulation" }>, section: Section) {
  if (!module.mapId) return true;
  const map = section.modules.find((candidate) => candidate.id === module.mapId);
  if (!map || map.type !== "map") return false;
  const nodeIds = new Set(map.nodes.map((node) => node.id));
  return module.rules.every((rule) => rule.outcome.highlights.every((id) => nodeIds.has(id))) && Boolean(module.fallback?.highlights.every((id) => nodeIds.has(id)) ?? true);
}
