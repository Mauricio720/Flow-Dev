import type { AgentChoice } from "../agents/agentTypes";
import type { ComprehensionFailure } from "./comprehensionErrors";
import type { ComprehensionProfile, SourceFile } from "./comprehensionSource";
import type { ExperienceContent } from "./experienceContent";

export class ComprehensionRunError extends Error {
  constructor(readonly reason: ComprehensionFailure | "cancelled", cause?: unknown) {
    super(reason, cause === undefined ? undefined : { cause });
    this.name = "ComprehensionRunError";
  }
}

export interface ComprehensionTextGateway {
  generate(input: { choice: AgentChoice; profile: ComprehensionProfile; files: SourceFile[]; signal: AbortSignal }): Promise<ExperienceContent>;
}

export interface ComprehensionImageGateway {
  readonly choice: AgentChoice;
  draw(input: { purpose: string; scene: string; signal: AbortSignal }): Promise<{ altText: string; png: Uint8Array }>;
}
