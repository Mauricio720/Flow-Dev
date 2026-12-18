import { and, eq, gt } from "drizzle-orm";
import type { NotificationCaptureFactsDao } from "../../../../application/database/dao/notificationCaptureFactsDao";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskExecutionReviews, taskTerminalEvents, taskTerminalSessions } from "../../schema";

const APPROVED_STATUS = "approved";
const FILE_EDIT_KIND = "file_edit";

export class DrizzleNotificationCaptureFactsDao implements NotificationCaptureFactsDao {
  constructor(private readonly database: Database) {}
  async session(sessionId: string) {
    const [row] = await this.database.select({ taskId: taskTerminalSessions.taskId, projectId: taskTerminalSessions.projectId, purpose: taskTerminalSessions.purpose }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
    if (!row) return null;
    return { ...row, directTurnReady: await this.directTurnReady(sessionId) };
  }
  private async directTurnReady(sessionId: string) {
    const [review] = await this.database.select({ id: taskExecutionReviews.id }).from(taskExecutionReviews).where(eq(taskExecutionReviews.executionSessionId, sessionId)).limit(1);
    if (review) return false;
    const [criteria] = await this.database.select({ decidedAt: taskAcceptanceCriteria.decidedAt }).from(taskAcceptanceCriteria).where(and(eq(taskAcceptanceCriteria.sessionId, sessionId), eq(taskAcceptanceCriteria.status, APPROVED_STATUS))).limit(1);
    if (!criteria?.decidedAt) return false;
    const [edit] = await this.database.select({ id: taskTerminalEvents.id }).from(taskTerminalEvents).where(and(eq(taskTerminalEvents.sessionId, sessionId), eq(taskTerminalEvents.kind, FILE_EDIT_KIND), gt(taskTerminalEvents.occurredAt, criteria.decidedAt))).limit(1);
    return Boolean(edit);
  }
}
