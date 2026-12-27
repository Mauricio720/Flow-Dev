import type { ComprehensionFailure } from "./comprehensionErrors";
import type { ComprehensionProfile, Relation, SourceBundle, SourceFile, UnreadReference } from "./comprehensionSource";
import type { ExperienceContentV2, ExperienceReportV2 } from "./contract";
import type { ExperienceOrigin } from "./readableExperience";

export type ItemState = "none" | "generating" | "ready" | "outdated" | "failed";
export type RequestStage = "reading" | "composing";
export type RequestView = { id: string; kind: "text" | "illustration"; state: "queued" | "running" | "ready" | "failed" | "cancelled"; reason: ComprehensionFailure | null; createdAt: string; stalledMachine: string | null; stage: RequestStage | null };
export type IllustrationView = { key: string; imageId: string | null; altText: string | null; request: RequestView | null };
export type ExperienceView = { id: string; outdated: boolean; readable: boolean; content: ExperienceContentV2 | null; report: ExperienceReportV2 | null; origin: ExperienceOrigin | null; literalPanes: string[]; files: SourceFile[]; generatedAt: string; illustrations: IllustrationView[] };
export type SourceView = { title: string; profile: Pick<ComprehensionProfile, "id" | "roles">; files: SourceFile[]; unread: UnreadReference[]; relations: Relation[]; blocked: SourceBundle["blocked"] };
export type ComprehensionView = { source: SourceView; state: ItemState; experience: ExperienceView | null; oldFormat: boolean; request: RequestView | null };
