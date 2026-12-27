import type { ExperienceContentV2, ExperienceReportV2, Module, Question, SourceFile, UnitV2 } from "@flow-dev/api";
import type { IllustrationSlot } from "./experienceContract";

export type ModuleOf<T extends Module["type"]> = Extract<Module, { type: T }>;

export type StepChoice = { index: number; select: (index: number) => void };

export type ExperienceSectionsProps = {
  content: ExperienceContentV2;
  report: ExperienceReportV2;
  files: SourceFile[];
  roles: { id: string; label: string }[];
  literalPanes: string[];
  illustrations: IllustrationSlot[];
  onRedoIllustration?: (key: string) => void;
  redoOnlyFailed?: boolean;
  stepChoice?: StepChoice;
};

export type ModuleAccess = {
  unitsById: Map<string, UnitV2>;
  doubtfulForce: Set<string>;
  literalPanes: Set<string>;
  openEvidence: (title: string, unitIds: string[]) => void;
  questionsById: Map<string, Question>;
  illustrations: IllustrationSlot[];
  onRedoIllustration?: (key: string) => void;
  redoOnlyFailed?: boolean;
};
