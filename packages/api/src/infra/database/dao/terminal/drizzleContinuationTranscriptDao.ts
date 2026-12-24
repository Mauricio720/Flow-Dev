import { and, asc, eq, inArray } from "drizzle-orm";
import type { ContinuationRows, ContinuationTranscriptDao } from "../../../../application/database/dao/continuationTranscriptDao";
import type { MessageRole, RequestKind, RequestPayload, RequestStatus } from "../../../../application/terminal/sessionInteraction";
import type { Database } from "../../client";
import { taskTerminalAttachments, taskTerminalMessages, taskTerminalRequests } from "../../schema";

const QUESTION_KIND = "question";
const KEPT_STATUSES = ["pending", "answered"];
const KEPT_ROLES = ["user", "assistant"];

export class DrizzleContinuationTranscriptDao implements ContinuationTranscriptDao {
  constructor(private readonly database: Database) {}

  async rowsOf(sessionId: string): Promise<ContinuationRows> {
    const [messages, questions, attachments] = await Promise.all([this.messages(sessionId), this.questions(sessionId), this.attachments(sessionId)]);
    return { messages, questions, attachmentNames: attachments.map((row) => row.originalName) };
  }

  private async messages(sessionId: string) {
    const filter = and(eq(taskTerminalMessages.sessionId, sessionId), inArray(taskTerminalMessages.role, KEPT_ROLES));
    const rows = await this.database.select().from(taskTerminalMessages).where(filter).orderBy(asc(taskTerminalMessages.occurredAt), asc(taskTerminalMessages.id));
    return rows.map((row) => ({ ...row, role: row.role as MessageRole }));
  }

  private async questions(sessionId: string) {
    const filter = and(eq(taskTerminalRequests.sessionId, sessionId), eq(taskTerminalRequests.kind, QUESTION_KIND), inArray(taskTerminalRequests.status, KEPT_STATUSES));
    const rows = await this.database.select().from(taskTerminalRequests).where(filter).orderBy(asc(taskTerminalRequests.createdAt), asc(taskTerminalRequests.id));
    return rows.map((row) => ({ ...row, kind: row.kind as RequestKind, status: row.status as RequestStatus, payload: row.payload as RequestPayload }));
  }

  private attachments(sessionId: string) {
    return this.database.select({ originalName: taskTerminalAttachments.originalName }).from(taskTerminalAttachments).where(eq(taskTerminalAttachments.sessionId, sessionId)).orderBy(asc(taskTerminalAttachments.createdAt), asc(taskTerminalAttachments.originalName));
  }
}
