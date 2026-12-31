import type { MapSnapshot } from "../../application-map/mapTypes";
import type { ReadReference } from "../../application-map/mapReferences";
import type { MapChatClaim } from "./mapChatWorkerDao";
import type { AgentChoice } from "../../agents/agentTypes";
import type { Operation } from "../../application-map/mapOperations";
import type { MapWriteSummary } from "../../application-map/mapResult";
import type { RemovalList } from "../../application-map/removalSet";

export type MapDao = {
  snapshot(projectId: string): Promise<MapSnapshot | null>;
  version(projectId: string): Promise<Pick<MapSnapshot, "revision" | "layout"> | null>;
  apply(input: { claim: MapChatClaim; choice: AgentChoice; references: ReadReference[]; operations: Operation[]; message: string; now: Date }): Promise<false | MapWriteSummary>;
  respond(input: { claim: MapChatClaim; choice: AgentChoice; message: string; now: Date }): Promise<boolean>;
  confirmRemoval(input: { actorId: string; projectId: string; requestId: string; listHash: string; now: Date }): Promise<{ changed: false; revisions: number[] } | { changed: true; removal: RemovalList }>;
  movePositions(input: { projectId: string; positions: { entityId: string; x: number; y: number }[] }): Promise<number>;
};
