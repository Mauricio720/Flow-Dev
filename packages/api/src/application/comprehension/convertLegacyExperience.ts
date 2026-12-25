import type { ExperienceContent, Unit } from "./experienceContent";
import type { ExperienceReport } from "./experienceReport";
import type { ExperienceContentV2, ExperienceReportV2, UnitV2 } from "./contract";
import { convertLegacyBlock } from "./convertLegacyBlock";

function convertUnits(units: Unit[]): UnitV2[] {
  return units.map((unit) => ({ ...unit, severity: null, state: null }));
}

export function convertLegacyExperience(content: ExperienceContent, report: ExperienceReport): { content: ExperienceContentV2; report: ExperienceReportV2 } {
  return {
    content: { version: 2, units: convertUnits(content.units), plan: null, sections: content.blocks.map((block) => ({ id: block.id, title: null, opening: false, layout: "wide", modules: [convertLegacyBlock(block)] })) },
    report: { ...report, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [] },
  };
}
