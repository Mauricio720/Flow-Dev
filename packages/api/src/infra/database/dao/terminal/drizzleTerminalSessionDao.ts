import { and, eq, ne, notInArray } from "drizzle-orm";
import { FINAL_SESSION_STATUSES } from "../../../../application/terminal/terminalSessionStatus";
import { NO_ATTACHMENT_LINKS, type SessionAttachmentLinks } from "../../../../application/database/dao/terminalAttachmentLinks";
import type { CreateTerminalSessionInput, CreatedTerminalSession, TerminalSessionDao } from "../../../../application/database/dao/terminalSessionDao";
import type { Database } from "../../client";
import { taskReviewCycles, taskTerminalSessions } from "../../schema";
import { isUsageLimitNote } from "../../../../application/services/terminal/usageLimitNote";
import { linkAttachments, releaseAttachments } from "./terminalAttachmentLinks";
import { readLastOpened } from "./terminalLastOpened";
import { readApprovedPlanning } from "./terminalPromptSource";
import type { WorkNotificationRecorder } from "../../../../application/services/notifications/workNotificationRecorder";
import { findSessionByRequestKey, insertOrRelaunch, toSessionRecord } from "./terminalSessionWrites";
import { createReview } from "../execution-review/executionReviewWrites";

const LAUNCH_FAILED_STATUS = "launch_failed";
const FOLDER_FREE_STATUSES = [...FINAL_SESSION_STATUSES, "interrupted"];

export class DrizzleTerminalSessionDao implements TerminalSessionDao {
  constructor(private readonly database: Database, private readonly notifications?: WorkNotificationRecorder) {}

  approvedPlanning(taskId: string) {
    return readApprovedPlanning(this.database, taskId);
  }

  lastOpened(taskId: string) {
    return readLastOpened(this.database, taskId);
  }

  async findById(sessionId: string) {
    const [row] = await this.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
    return row ? toSessionRecord(row) : null;
  }

  findByRequestKey(userId: string, requestKey: string) {
    return findSessionByRequestKey(this.database, userId, requestKey);
  }

  create(input: CreateTerminalSessionInput, links: SessionAttachmentLinks = NO_ATTACHMENT_LINKS): Promise<CreatedTerminalSession> {
    return this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const { executionReviewer, ...sessionInput } = input;
      const result = await insertOrRelaunch(database, sessionInput);
      if (result.created) await linkAttachments(database, result.session, links);
      if (result.created && executionReviewer) await createReview(database, { taskId: result.session.taskId, executionSessionId: result.session.id, reviewer: executionReviewer });
      return result;
    });
  }

  async hasActiveSession(taskId: string, userId: string, exceptSessionId?: string) {
    const filter = and(eq(taskTerminalSessions.taskId, taskId), eq(taskTerminalSessions.userId, userId), notInArray(taskTerminalSessions.status, [...FINAL_SESSION_STATUSES]), exceptSessionId ? ne(taskTerminalSessions.id, exceptSessionId) : undefined);
    const [row] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(filter).limit(1);
    return row !== undefined;
  }

  async hasActiveSessionAtPath(input: { path: string; hostId: string }) {
    const filter = and(eq(taskTerminalSessions.checkoutPath, input.path), eq(taskTerminalSessions.hostId, input.hostId), notInArray(taskTerminalSessions.status, FOLDER_FREE_STATUSES));
    const [row] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(filter).limit(1);
    return row !== undefined;
  }

  async markLaunchFailed(sessionId: string, reason: string) {
    const failed = await this.database.transaction(async (tx) => {
      const database = tx as unknown as Database;
      const [row] = await database.update(taskTerminalSessions).set({ launchFailedAt: new Date(), launchError: reason, status: LAUNCH_FAILED_STATUS }).where(eq(taskTerminalSessions.id, sessionId)).returning({ taskId: taskTerminalSessions.taskId, projectId: taskTerminalSessions.projectId, launchError: taskTerminalSessions.launchError, reviewCycleId: taskTerminalSessions.reviewCycleId });
      await releaseAttachments(database, sessionId);
      const [cycle] = row?.reviewCycleId ? await database.select({ kind: taskReviewCycles.kind }).from(taskReviewCycles).where(eq(taskReviewCycles.id, row.reviewCycleId)).limit(1) : [];
      if (cycle?.kind === "regression") return null;
      return row;
    });
    if (failed) await this.notifications?.record({ code: isUsageLimitNote(reason) ? "EV-20" : "EV-13", projectId: failed.projectId, taskId: failed.taskId, occurrence: sessionId, refs: { sessionId }, ...(failed.launchError ? { detail: { kind: "text", text: failed.launchError } } : {}) });
  }

  async markPrepared(sessionId: string, at: Date) {
    await this.database.update(taskTerminalSessions).set({ preparedAt: at }).where(eq(taskTerminalSessions.id, sessionId));
  }

  async markAgentVersion(sessionId: string, version: string) {
    await this.database.update(taskTerminalSessions).set({ agentVersion: version }).where(eq(taskTerminalSessions.id, sessionId));
  }
}
