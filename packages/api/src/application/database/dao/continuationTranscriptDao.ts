import type { SessionMessageRecord, SessionRequestRecord } from "../../terminal/sessionInteractionPorts";

export type ContinuationRows = { messages: SessionMessageRecord[]; questions: SessionRequestRecord[]; attachmentNames: string[] };

export interface ContinuationTranscriptDao {
  rowsOf(sessionId: string): Promise<ContinuationRows>;
}
