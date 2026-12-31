import type { SessionPrincipal } from "../../../context";
import type { PROJECT_READING_KIND } from "../../application-map/projectReadingRules";

export type MapChatContext = { levelId: string | null; selected: { kind: "entity" | "connection"; id: string } | null; kind?: typeof PROJECT_READING_KIND };
export type MapChatRequest = { requestId: string; mapId: string; projectId: string; userId: string; hostId: string; state: "queued" | "running" | "done" | "failed" | "cancelled"; message: string; context: MapChatContext; attempts: number; fence: number };
export type MapChatSubmission = { projectId: string; userId: string; requestKey: string; hostId: string; message: string; context: MapChatContext };

export interface MapChatDao {
  submit(input: MapChatSubmission): Promise<MapChatRequest>;
  retry(actor: SessionPrincipal, input: { projectId: string; requestId: string; requestKey: string; hostId: string }): Promise<MapChatRequest>;
  cancel(actor: SessionPrincipal, input: { projectId: string; requestId: string }): Promise<MapChatRequest>;
  discardRemoval(actor: SessionPrincipal, input: { projectId: string; requestId: string }): Promise<void>;
}
