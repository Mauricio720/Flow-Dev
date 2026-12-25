import type { AgentChoice } from "../agents/agentTypes";
import type { ComprehensionFailure } from "./comprehensionErrors";
import type { ComprehensionProfile, SourceFile } from "./comprehensionSource";
import type { UnitV2 } from "./contract/unit";
import type { ExperienceReportV2 } from "./contract/report";

export class ComprehensionRunError extends Error {
  constructor(readonly reason: ComprehensionFailure | "cancelled", cause?: unknown, readonly details?: { units?: number; discarded?: number; attempts?: number; discardedReasons?: string[]; refusals?: string[] }) {
    super(reason, cause === undefined ? undefined : { cause });
    this.name = "ComprehensionRunError";
  }
}

export interface ComprehensionTextGateway {
  read(input: { choice: AgentChoice; profile: ComprehensionProfile; files: SourceFile[]; signal: AbortSignal }): Promise<UnitV2[]>;
  compose(input: { choice: AgentChoice; profile: ComprehensionProfile; files: SourceFile[]; units: UnitV2[]; report: ExperienceReportV2; refusals: string[]; signal: AbortSignal }): Promise<unknown>;
}

export interface ComprehensionImageGateway {
  readonly choice: AgentChoice;
  draw(input: { purpose: string; scene: string; signal: AbortSignal }): Promise<{ altText: string; png: Uint8Array }>;
}
