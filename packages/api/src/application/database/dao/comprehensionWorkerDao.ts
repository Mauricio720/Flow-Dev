import type { ExperienceContent } from "../../comprehension/experienceContent";
import type { ExperienceReport } from "../../comprehension/experienceReport";
import type { SourceFile, UnreadReference } from "../../comprehension/comprehensionSource";
import type { ComprehensionFailure } from "../../comprehension/comprehensionErrors";
import type { RequestKind } from "./comprehensionDao";

export type ComprehensionClaim = { requestId: string; experienceId: string; projectId: string; profile: string; kind: RequestKind; illustrationKey: string | null; hostId: string; fence: number; attempts: number; files: SourceFile[]; unread: UnreadReference[]; requestedBy: string | null; sourceType: string; sourceRef: string };
export type TextSettlement = { content: ExperienceContent; report: ExperienceReport; agent: string; model: string; effort: string };
export type IllustrationSettlement = { altText: string; png: Uint8Array };

export interface ComprehensionWorkerDao {
  claim(input: { hostId: string; kind: RequestKind }): Promise<ComprehensionClaim | null>;
  heartbeat(claim: ComprehensionClaim): Promise<boolean>;
  completeText(claim: ComprehensionClaim, result: TextSettlement): Promise<boolean>;
  completeIllustration(claim: ComprehensionClaim, result: IllustrationSettlement): Promise<boolean>;
  fail(claim: ComprehensionClaim, reason: ComprehensionFailure): Promise<boolean>;
  requeue(claim: ComprehensionClaim): Promise<boolean>;
  discard(claim: ComprehensionClaim): Promise<boolean>;
  sweep(): Promise<number>;
}
