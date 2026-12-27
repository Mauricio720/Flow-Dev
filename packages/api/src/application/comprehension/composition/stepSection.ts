import type { Section } from "../contract/content";

export function stepSection(section: Section): Section {
  const main = section.modules.find((module) => module.type !== "illustration") ?? section.modules[0]!;
  const others = section.modules.filter((module) => module !== main);
  const modules = [{ ...main, emphasis: "lead" as const, depth: "essential" as const }, ...others.map((module) => ({ ...module, emphasis: "standard" as const, depth: "essential" as const }))];
  return { ...section, title: null, opening: false, layout: "wide", modules };
}
