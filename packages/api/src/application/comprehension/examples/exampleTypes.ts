import type { ComprehensionProfile, SourceFile, UnreadReference } from "../comprehensionSource";
import type { ExperienceContentV2 } from "../contract/content";
import type { ExperienceReportV2 } from "../contract/report";
import type { ExampleEntry } from "./exampleCatalog";

export type ExampleSource = { example: ExampleEntry; profile: ComprehensionProfile; files: SourceFile[]; unread: UnreadReference[]; commit: string };

export type ExampleSummary = { id: string; profile: string; document: string; commit: string; agent: string; model: string; effort: string; generatedAt: string; hasProductEntry: boolean };
export type ComprehensionExample = ExampleSummary & {
  roles: ComprehensionProfile["roles"]; files: SourceFile[]; unread: UnreadReference[];
  content: ExperienceContentV2; report: ExperienceReportV2; literalPanes: string[]; images: Record<string, string>;
};
