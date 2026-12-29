import type { PreparingDocumentsDao } from "../../database/dao/preparingDocumentsDao";
import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { SessionMessageDao } from "../../terminal/sessionInteractionPorts";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";
import { errorFields, type SessionLog } from "./sessionLog";
import { PREPARING_DOCUMENT_NOTE } from "./sessionNotes";

export type PreparedSession = Pick<TerminalSessionRecord, "id" | "taskId" | "purpose">;
export type DocumentPreparationDeps = {
  prepare: (sessionId: string) => Promise<void>;
  documents: PreparingDocumentsDao;
  messages: Pick<SessionMessageDao, "insertSystemMessage">;
  hostId: string;
  now: () => Date;
  wait: (ms: number, signal: AbortSignal) => Promise<void>;
  log: SessionLog;
};

const DELIVERING_PURPOSES: readonly SessionPurposeKind[] = ["route", "generate_tasks"];
const POLL_MS = 2_000;
const MAX_POLLS = 300;
const MAX_STALLED_POLLS = 30;

export class DocumentPreparation {
  constructor(private readonly deps: DocumentPreparationDeps) {}

  async begin(session: PreparedSession) {
    if (!DELIVERING_PURPOSES.includes(session.purpose)) return false;
    try {
      await this.deps.prepare(session.id);
      return await this.progress(session) !== null;
    } catch (error) {
      this.deps.log.error("document_preparation_failed", { sessionId: session.id, ...errorFields(error) });
      return false;
    }
  }

  async finished(session: PreparedSession, signal: AbortSignal) {
    try {
      await this.deps.messages.insertSystemMessage({ sessionId: session.id, content: PREPARING_DOCUMENT_NOTE, occurredAt: this.deps.now() });
      const result = await this.follow(session, signal);
      this.deps.log.info("document_preparation_finished", { sessionId: session.id, result });
    } catch (error) {
      this.deps.log.error("document_preparation_failed", { sessionId: session.id, ...errorFields(error) });
    }
  }

  private async follow(session: PreparedSession, signal: AbortSignal) {
    let stalledPolls = 0;
    for (let poll = 0; poll < MAX_POLLS; poll += 1) {
      await this.deps.wait(POLL_MS, signal);
      if (signal.aborted) return "released";
      const progress = await this.progress(session);
      if (progress === null) return "settled";
      stalledPolls = progress === "stalled" ? stalledPolls + 1 : 0;
      if (stalledPolls >= MAX_STALLED_POLLS) return "stalled";
    }
    return "timeout";
  }

  private progress({ taskId }: PreparedSession) {
    return this.deps.documents.progress({ taskId, hostId: this.deps.hostId, now: new Date() });
  }
}
