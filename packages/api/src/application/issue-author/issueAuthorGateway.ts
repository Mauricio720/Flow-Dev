import type { AgentImage, OmittedImage } from "../agents/agentImages";
import type { IssueDraft } from "../services/tasks/taskContracts";
import type { MapSnapshot } from "../application-map/mapTypes";
import type { ReadReference } from "../application-map/mapReferences";
import type { MapOrigin } from "../services/map-links/conversationOrigin";
import type { TaskMessage } from "../services/tasks/taskContracts";

export type GenerationMapEntry = { alias: string; kind: "entity" | "connection"; name: string; type: string; technology?: string | null; parent?: string | null; source?: string | null; target?: string | null; responsibility?: string | null };
export type GenerationInput = { protocolVersion: 1; operationId: string; executionId: string; messages: Array<Pick<TaskMessage, "role" | "content">>; currentDraft: IssueDraft | null; baseRevisionId: string | null; retainedEvidence: unknown[]; contextCapability: string; images: AgentImage[]; omittedImages: OmittedImage[]; mapIndex: GenerationMapEntry[] | null; mapReferences: ReadReference[]; mapSnapshot: MapSnapshot | null; mapOrigin: MapOrigin | null };
export type ToolOutcome = { toolCallId: string; status: "done" | "empty" | "unavailable"; evidenceIds: string[]; durationMs: number; reason?: string };
export type GenerationResult = { status: "needs_clarification"; question: string } | { status: "draft_ready"; draft: IssueDraft };
export type GenerationEnvelope = { protocolVersion: 1; operationId: string; executionId: string; result: GenerationResult; activity: ToolOutcome[] };

export interface IssueAuthorGateway {
  generate(input: GenerationInput): Promise<GenerationEnvelope>;
}
