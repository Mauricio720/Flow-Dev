"use client";

import { useState } from "react";
import type { Section } from "@flow-dev/api";
import { decideOutcomes, initialSelection, type Selection } from "../../outcomeModel";

export function useSectionSimulations(section: Section) {
  const [selections, setSelections] = useState<Record<string, Selection>>({});
  const resultsFor = (mapId: string) => [...new Set(section.modules.flatMap((module) => {
    if (module.type !== "simulation" || module.mapId !== mapId) return [];
    return decideOutcomes(module, selections[module.id] ?? initialSelection(module)).highlights;
  }))];
  const select = (moduleId: string) => (selection: Selection) => setSelections((current) => ({ ...current, [moduleId]: selection }));
  return { selections, select, resultsFor };
}

export type SectionSimulations = ReturnType<typeof useSectionSimulations>;
