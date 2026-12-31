import type { AgentChoice } from "../../agents/agentTypes";
import type { MapChatContext } from "./mapChatDao";

export type MapChatClaim = { requestId: string; mapId: string; projectId: string; userId: string; hostId: string; fence: number; attempts: number; message: string; context: MapChatContext };
export type MapChatWorkerDao = {
  claim(hostId: string): Promise<MapChatClaim | null>;
  heartbeat(claim: MapChatClaim): Promise<boolean>;
  assign(claim: MapChatClaim, choice: AgentChoice): Promise<void>;
  fail(claim: MapChatClaim, reason: string): Promise<boolean>;
  requeue(claim: MapChatClaim): Promise<boolean>;
  sweep(): Promise<number>;
};
