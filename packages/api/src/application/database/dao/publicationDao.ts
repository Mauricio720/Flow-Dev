import type { AgentChoice } from "../../terminal/sessionAgentCatalog";

export type PublicationState = "publishing" | "opened" | "blocked";
export type IssueReference = "closes" | "refs";
export type PublicationRecord = {
  id: string; taskId: string; projectId: string; hostId: string; startedBy: string; requestKey: string;
  sessionId: string | null; agent: AgentChoice["agent"]; model: string; effort: string; branch: string;
  baseBranch: string; issueReference: IssueReference; state: PublicationState; prUrl: string | null;
  reason: string | null; report: string | null; startedAt: Date; finishedAt: Date | null; revision: number;
};
export type NewPublication = Omit<PublicationRecord, "id" | "sessionId" | "prUrl" | "reason" | "report" | "startedAt" | "finishedAt" | "revision" | "state">;

export interface PublicationDao {
  insertPublishing(input: NewPublication): Promise<PublicationRecord | "conflict">;
  findByRequestKey(input: { startedBy: string; requestKey: string }): Promise<PublicationRecord | null>;
  latestForTask(taskId: string): Promise<PublicationRecord | null>;
  lastOpenedForTask(taskId: string): Promise<PublicationRecord | null>;
  listPublishingForHost(hostId: string): Promise<PublicationRecord[]>;
  attachSession(input: { id: string; sessionId: string; revision: number }): Promise<boolean>;
  finish(input: { id: string; revision: number; state: "opened" | "blocked"; prUrl: string | null; reason: string | null; report: string | null; at: Date }): Promise<boolean>;
}
