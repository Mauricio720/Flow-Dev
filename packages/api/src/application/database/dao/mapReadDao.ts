import type { AgentProvider } from "../../agents/agentTypes";
import type { MapRequestFailure } from "../../application-map/mapErrors";
import type { CodeRef } from "../../application-map/mapTypes";
import type { RemovalList } from "../../application-map/removalSet";
import type { MapAppliedChange, MapRefusedChange } from "../../application-map/mapResult";

export type MapRevisionValues = { name?: string; type?: string; state?: string; technology?: string | null; responsibility?: string | null; codeRefs?: CodeRef[]; parentId?: string | null; sourceId?: string; targetId?: string; direction?: string; protocol?: string | null; evidence?: string | null };
export type MapRevisionItem = { number: number; itemKind: "entity" | "connection"; itemId: string; action: "created" | "updated" | "removed" | "restored"; before: MapRevisionValues | null; after: MapRevisionValues | null; authorName: string | null; issue: { taskId: string; issueNumber: number } | null; createdAt: Date };
export type MapHistoryPage = { items: MapRevisionItem[]; nextCursor: number | null; found: boolean };
export type MapChatMessage = { id: string; sequence: number; role: "user" | "assistant" | "system"; content: string; requestId: string | null; createdAt: Date };
export type MapRequestState = "queued" | "running" | "done" | "failed" | "cancelled";
export type MapRequestSummary = { id: string; state: MapRequestState; reason: MapRequestFailure | null; provider: AgentProvider | null; result: { applied: MapAppliedChange[]; refused: MapRefusedChange[] } | null };
export type MapActiveRequest = { id: string; state: MapRequestState; createdAt: Date; machine: string | null; stalledMachine: string | null };
export type MapPendingRemoval = { requestId: string; removal: RemovalList };
export type MapChatRead = { messages: MapChatMessage[]; requests: MapRequestSummary[]; nextCursor: number | null; active: MapActiveRequest | null; removal: MapPendingRemoval | null };

export interface MapReadDao {
  history(projectId: string, itemId: string, cursor?: number): Promise<MapHistoryPage>;
  chat(input: { projectId: string; userId: string; cursor?: number; currentHostId: string; now: Date }): Promise<MapChatRead>;
}
