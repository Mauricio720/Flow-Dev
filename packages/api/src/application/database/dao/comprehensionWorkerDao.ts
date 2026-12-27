import type { AgentChoice } from "../../agents/agentTypes";
import type { ExperienceReportV2 } from "../../comprehension/contract/report";
import type { UnitV2 } from "../../comprehension/contract/unit";
import type { RequestStage } from "../../comprehension/comprehensionViews";
import type { ExperienceContentV2 } from "../../comprehension/contract/content";
import type { SourceFile, UnreadReference } from "../../comprehension/comprehensionSource";
import type { ComprehensionFailure } from "../../comprehension/comprehensionErrors";
import type { RequestKind } from "./comprehensionDao";

export type ComprehensionClaim = { requestId: string; experienceId: string; projectId: string; profile: string; kind: RequestKind; illustrationKey: string | null; hostId: string; fence: number; attempts: number; files: SourceFile[]; unread: UnreadReference[]; requestedBy: string | null; sourceType: string; sourceRef: string; sourceHash: string; stage: RequestStage | null; knowledge: StoredKnowledge | null };
export type StoredKnowledge = { version: 2; units: UnitV2[]; report: ExperienceReportV2; choice: AgentChoice; roles?: string[] };
export type TextSettlement = { content: ExperienceContentV2; report: ExperienceReportV2; agent: string; model: string; effort: string; identities: Record<string, string> };
export type TextSaved = { keptImages: number };
export type IllustrationSettlement = { altText: string; png: Uint8Array; identity: string };

export interface ComprehensionWorkerDao {
  claim(input: { hostId: string; kind: RequestKind }): Promise<ComprehensionClaim | null>;
  heartbeat(claim: ComprehensionClaim): Promise<boolean>;
  beginStage(claim: ComprehensionClaim, stage: RequestStage): Promise<boolean>;
  saveKnowledge(claim: ComprehensionClaim, knowledge: StoredKnowledge): Promise<boolean>;
  failComposition(claim: ComprehensionClaim, reason: ComprehensionFailure, partial: StoredKnowledge): Promise<boolean>;
  completeText(claim: ComprehensionClaim, result: TextSettlement): Promise<TextSaved | null>;
  completeIllustration(claim: ComprehensionClaim, result: IllustrationSettlement): Promise<boolean>;
  fail(claim: ComprehensionClaim, reason: ComprehensionFailure): Promise<boolean>;
  requeue(claim: ComprehensionClaim): Promise<boolean>;
  discard(claim: ComprehensionClaim): Promise<boolean>;
  sweep(): Promise<number>;
}
