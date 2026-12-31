import type { MapSnapshot } from "../../application-map/mapTypes";
import type { MapChatContext } from "./mapChatDao";

export type MapPromptData = { message: string; context: MapChatContext; snapshot: MapSnapshot; messages: { role: string; content: string }[]; revisions: unknown[]; removed: unknown[] };

export interface MapPromptDao {
  read(projectId: string, userId: string, requestId: string): Promise<MapPromptData | null>;
}
