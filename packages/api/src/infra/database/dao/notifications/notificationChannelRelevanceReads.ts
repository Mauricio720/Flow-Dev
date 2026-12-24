import { and, eq, gt, inArray, ne } from "drizzle-orm";
import type { NotificationDelivery } from "../../../../application/database/dao/notificationDeliveryDao";
import type { Database } from "../../client";
import { taskReviewCycles } from "../../schema/tasks/reviewCycles";
import { taskPublications } from "../../schema/tasks/publications";
import { taskTerminalRequests } from "../../schema/tasks/sessionInteraction";
import { taskTerminalSessions } from "../../schema/tasks/terminal";
import { taskManualTestGuides } from "../../schema/tasks/manualTestGuides";

export class NotificationChannelRelevanceReads {
  constructor(private readonly database: Database) {}
  async ev02Relevant(delivery: NotificationDelivery) {
    const detail = delivery.content?.detail as { kind?: string } | undefined;
    if (delivery.channel !== "telegram" || detail?.kind !== "question" || typeof delivery.refs.requestId !== "string") return this.sessionAsking(delivery.refs.sessionId);
    const [row] = await this.database.select({ id: taskTerminalRequests.id }).from(taskTerminalRequests).where(and(eq(taskTerminalRequests.id, delivery.refs.requestId), eq(taskTerminalRequests.status, "pending"))).limit(1);
    return Boolean(row);
  }
  async qaApproved(id: unknown, taskId: string) {
    if (!await this.qaState(id, "approved")) return false;
    const [publication] = await this.database.select({ id: taskPublications.id }).from(taskPublications).where(and(eq(taskPublications.taskId, taskId), eq(taskPublications.state, "publishing"))).limit(1);
    return !publication;
  }
  async qaState(id: unknown, state: string) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, id), eq(taskReviewCycles.kind, "qa"), eq(taskReviewCycles.state, state))).limit(1);
    return Boolean(row);
  }
  async regressionApproved(id: unknown, taskId: string) {
    if (!await this.regressionState(id, "approved")) return false;
    const [publication] = await this.database.select({ id: taskPublications.id }).from(taskPublications).where(and(eq(taskPublications.taskId, taskId), eq(taskPublications.state, "publishing"))).limit(1);
    return !publication;
  }
  async regressionState(id: unknown, state: string, round?: unknown) {
    if (typeof id !== "string" || (round !== undefined && typeof round !== "number")) return false;
    const filters = [eq(taskReviewCycles.id, id), eq(taskReviewCycles.kind, "regression"), eq(taskReviewCycles.state, state)];
    if (typeof round === "number") filters.push(eq(taskReviewCycles.round, round));
    const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(...filters)).limit(1);
    return Boolean(row);
  }
  async sessionEventCurrent(id: unknown, taskId: string, statuses: string[]) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskTerminalSessions.id, openedAt: taskTerminalSessions.openedAt }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.id, id), inArray(taskTerminalSessions.status, statuses))).limit(1);
    if (!row) return false;
    const [newSession] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.taskId, taskId), ne(taskTerminalSessions.id, id), gt(taskTerminalSessions.openedAt, row.openedAt))).limit(1);
    return !newSession;
  }
  async manualTestGuideCurrent(id: unknown, taskId: string) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ createdAt: taskManualTestGuides.createdAt }).from(taskManualTestGuides).where(and(eq(taskManualTestGuides.id, id), eq(taskManualTestGuides.state, "ready"))).limit(1);
    if (!row) return false;
    const [newGuide] = await this.database.select({ id: taskManualTestGuides.id }).from(taskManualTestGuides).where(and(eq(taskManualTestGuides.taskId, taskId), ne(taskManualTestGuides.id, id), gt(taskManualTestGuides.createdAt, row.createdAt))).limit(1);
    return !newGuide;
  }
  private async sessionAsking(id: unknown) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.id, id), eq(taskTerminalSessions.status, "asking"))).limit(1);
    return Boolean(row);
  }
}
