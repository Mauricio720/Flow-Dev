import type { ExperienceReport } from "../experienceReport";

export type ExperienceReportV2 = ExperienceReport & {
  uncoveredRules: { path: string; start: number; end: number }[];
  doubtfulForce: string[];
  discardedModules: { title: string; type: string; reason: string }[];
  unansweredQuestions: string[];
};
