import type { Module } from "../contract/module";
import type { Section } from "../contract/content";
import type { UnitV2 } from "../contract/unit";
import { checkLinks } from "./checkLinks";
import { checkNumbers } from "./checkNumbers";
import { checkScene } from "./checkScene";
import { checkSimulationLinks } from "./checkSimulationLinks";
import { moduleUnitIds } from "./moduleUnitIds";
import type { DiscardedShape } from "./checkShape";
import { LIMITS } from "../contract/limits";

type Discarded = { module: unknown; reason: string };
type AssembleInput = { sections: Section[]; units: UnitV2[]; questionMap: Map<string, { representation: string; learns: string | null }>; invalidQuestions: Set<string>; files: Parameters<typeof checkScene>[2]; prior: DiscardedShape[] };

export function assembleSections(input: AssembleInput) {
  const discarded: Discarded[] = [...input.prior];
  const sections = input.sections.map((section) => ({ ...section, modules: section.modules.filter((module) => keepModule(module, section, input, discarded)) }));
  const linked = sections.map((section) => ({ ...section, modules: section.modules.filter((module) => keepSimulation(module, section, discarded)) }));
  const limited = limitIllustrations(linked, discarded);
  return { sections: limited.filter((section) => section.modules.length > 0).map((section, index) => ({ ...section, opening: index === 0 && section.opening })), discarded };
}

function limitIllustrations(sections: Section[], discarded: Discarded[]) {
  let count = 0;
  const keys = new Set<string>();
  return sections.map((section) => ({ ...section, modules: section.modules.filter((module) => {
    if (module.type !== "illustration") return true;
    if (keys.has(module.key)) { discarded.push({ module, reason: "shape" }); return false; }
    keys.add(module.key);
    count += 1;
    if (count <= LIMITS.illustrations) return true;
    discarded.push({ module, reason: "too_many" });
    return false;
  }) }));
}

function keepModule(module: Module, section: Section, input: AssembleInput, discarded: Discarded[]) {
  const reason = moduleReason(module, section, input);
  if (!reason) return true;
  discarded.push({ module, reason });
  return false;
}

function moduleReason(module: Module, section: Section, input: AssembleInput) {
  if (moduleUnitIds(module).some((id) => !input.units.some((unit) => unit.id === id))) return "unknown_unit";
  if (!hasQuestion(module, input)) return "no_question";
  if (needsLearning(module) && !questionTeaches(module, input)) return "no_learning";
  if (!checkLinks(module)) return "broken_link";
  if (module.type === "chart" && !checkNumbers(module, input.units)) return "unproven_number";
  if (module.type === "illustration" && checkScene(module.purpose, module.scene, input.files)) return "unsafe_scene";
  if (module.type === "simulation" && !checkSimulationLinks(module, section)) return "broken_link";
  return null;
}

function hasQuestion(module: Module, input: AssembleInput) {
  if (!module.questionId || input.invalidQuestions.has(module.questionId)) return false;
  const question = input.questionMap.get(module.questionId);
  return Boolean(question && (module.type === "illustration" || question.representation === module.type));
}

function needsLearning(module: Module) {
  return ["map", "journey", "simulation", "storyboard", "screens", "cases"].includes(module.type);
}

function questionTeaches(module: Module, input: AssembleInput) {
  return Boolean(input.questionMap.get(module.questionId ?? "")?.learns);
}

function keepSimulation(module: Module, section: Section, discarded: Discarded[]) {
  if (module.type !== "simulation" || checkSimulationLinks(module, section)) return true;
  discarded.push({ module, reason: "broken_link" });
  return false;
}
