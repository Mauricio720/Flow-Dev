import type { StoredExperience } from "../database/dao/comprehensionDao";
import type { ExperienceContentV2, ExperienceReportV2 } from "./contract";
import { convertLegacyExperience } from "./convertLegacyExperience";
import { CONTRACT_VERSION, type ExperienceContent } from "./experienceContent";
import type { ExperienceReport } from "./experienceReport";

const LEGACY_VERSION = 1;
export const CURRENT_VERSION = CONTRACT_VERSION;

export type ExperienceOrigin = "composed" | "partial" | "legacy";
export type ReadableExperience = { content: ExperienceContentV2; report: ExperienceReportV2; origin: ExperienceOrigin };

export function readableExperience(stored: Pick<StoredExperience, "contractVersion" | "content" | "report">): ReadableExperience | null {
  const { content, report, contractVersion } = stored;
  if (!content || !report) return null;
  if (contractVersion === LEGACY_VERSION) return { ...convertLegacyExperience(content as ExperienceContent, report as ExperienceReport), origin: "legacy" };
  if (contractVersion !== CURRENT_VERSION) return null;
  const current = content as ExperienceContentV2;
  return { content: current, report: report as ExperienceReportV2, origin: current.plan ? "composed" : "partial" };
}

export function illustrationModules(content: ExperienceContentV2) {
  return content.sections.flatMap((section) => section.modules.flatMap((module) => module.type === "illustration" ? [module] : []));
}
