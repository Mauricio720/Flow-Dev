import type { SourceFile, UnreadReference } from "../../comprehension/comprehensionSource";
import type { ExperienceContent } from "../../comprehension/experienceContent";
import type { ExperienceReport } from "../../comprehension/experienceReport";
import type { ExperienceContentV2, ExperienceReportV2 } from "../../comprehension/contract";
import type { RequestStage } from "../../comprehension/comprehensionViews";
import type { ComprehensionFailure } from "../../comprehension/comprehensionErrors";

export type ExperienceKey = { projectId: string; profile: string; sourceHash: string };
export type OpeningKey = { userId: string; projectId: string; sourceType: string; sourceRef: string };
export type SourceKey = Omit<OpeningKey, "userId">;
export type RequestKind = "text" | "illustration";
export type RequestState = "queued" | "running" | "ready" | "failed" | "cancelled";
export type StoredExperience = ExperienceKey & { id: string; contractVersion: number; sourceFiles: { files: SourceFile[]; unread: UnreadReference[] }; content: ExperienceContent | ExperienceContentV2 | null; report: ExperienceReport | ExperienceReportV2 | null; agent: string | null; model: string | null; effort: string | null; generatedAt: Date | null };
export type StoredRequest = { id: string; experienceId: string; sourceType: string; sourceRef: string; kind: RequestKind; illustrationKey: string | null; hostId: string; requestedBy: string | null; state: RequestState; reason: ComprehensionFailure | null; attempts: number; fence: number; leaseUntil: Date | null; createdAt: Date; stage: RequestStage | null };
export type NewTextRequest = ExperienceKey & { contractVersion: number; files: SourceFile[]; unread: UnreadReference[]; sourceType: string; sourceRef: string; hostId: string; requestedBy: string | null };
export type NewIllustrationRequest = { experienceId: string; sourceType: string; sourceRef: string; illustrationKey: string; hostId: string; requestedBy: string };
export type CatalogStatesItem = { ref: string; profile: string; sourceHash: string | null };
export type CatalogStatesQuery = { projectId: string; userId: string; sourceType: string; items: CatalogStatesItem[] };
export type StoredItemState = { sourceRef: string; current: { id: string; generated: boolean } | null; openedId: string | null; request: StoredRequest | null };

export interface ComprehensionDao {
  findByKey(key: ExperienceKey): Promise<StoredExperience | null>;
  findById(experienceId: string): Promise<StoredExperience | null>;
  lastOpened(key: OpeningKey): Promise<StoredExperience | null>;
  latestGenerated(key: SourceKey): Promise<StoredExperience | null>;
  recordOpening(key: OpeningKey, experienceId: string): Promise<void>;
  findOpening(userId: string, experienceId: string): Promise<OpeningKey | null>;
  enqueueText(input: NewTextRequest): Promise<StoredRequest>;
  enqueueMissingText(input: NewTextRequest): Promise<StoredRequest | null>;
  enqueueIllustration(input: NewIllustrationRequest): Promise<StoredRequest>;
  findRequest(requestId: string): Promise<StoredRequest | null>;
  cancelQueued(requestId: string): Promise<StoredRequest | null>;
  latestRequests(experienceId: string): Promise<StoredRequest[]>;
  hostBusy(input: { hostId: string; kind: RequestKind; now: Date }): Promise<boolean>;
  states(input: CatalogStatesQuery): Promise<StoredItemState[]>;
}
