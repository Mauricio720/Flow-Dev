import type { Module, Section } from "@flow-dev/api";

const VISUAL_TYPES: Module["type"][] = ["illustration", "map", "journey", "simulation", "comparison", "storyboard", "screens", "chart"];

export function splitStepModules({ modules }: Section, withMain: boolean) {
  const isOpen = (module: Module, index: number) => (withMain && index === 0) || VISUAL_TYPES.includes(module.type);
  return { open: modules.filter(isOpen), folded: modules.filter((module, index) => !isOpen(module, index)) };
}
