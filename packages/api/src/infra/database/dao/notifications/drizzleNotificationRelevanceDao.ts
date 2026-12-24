import { and, eq, gt, ne } from "drizzle-orm";
import type { NotificationDelivery } from "../../../../application/database/dao/notificationDeliveryDao";
import type { NotificationRelevanceDao } from "../../../../application/database/dao/notificationRelevanceDao";
import type { Database } from "../../client";
import { taskPlanningDecisions } from "../../schema/tasks/planning";
import { taskAcceptanceCriteria } from "../../schema/tasks/acceptanceCriteria";
import { taskRouteSwitches } from "../../schema/tasks/routeSwitches";
import { taskReviewCycles } from "../../schema/tasks/reviewCycles";
import { taskTerminalSessions } from "../../schema/tasks/terminal";
import { tasks } from "../../schema/tasks/records";
import { taskOperations } from "../../schema/tasks/operations";
import { taskPublications } from "../../schema/tasks/publications";
import { taskSessionPlanRuns } from "../../schema/tasks/sessionPlanRuns";
import { NotificationCaptureRelevanceReads } from "./notificationCaptureRelevanceReads";
import { NotificationChannelRelevanceReads } from "./notificationChannelRelevanceReads";
import { ExecutionReviewRelevanceReads } from "./executionReviewRelevanceReads";

const LIMIT_STOPPED_STATUSES = ["interrupted", "launch_failed", "ended"];
const reference = (delivery: NotificationDelivery, key: string) => delivery.refs[key];

export class DrizzleNotificationRelevanceDao implements NotificationRelevanceDao {
  private readonly captureReads: NotificationCaptureRelevanceReads;
  private readonly channelReads: NotificationChannelRelevanceReads;
  private readonly executionReviewReads: ExecutionReviewRelevanceReads;
  constructor(private readonly database: Database) { this.captureReads = new NotificationCaptureRelevanceReads(database); this.channelReads = new NotificationChannelRelevanceReads(database); this.executionReviewReads = new ExecutionReviewRelevanceReads(database); }
  async isStillRelevant(delivery: NotificationDelivery) {
    if (delivery.kind === "EV-11") return true;
    if (!delivery.taskId) return false;
    switch (delivery.kind) {
      case "EV-01": return this.decisionPending(reference(delivery, "decisionId"));
      case "EV-02": return this.channelReads.ev02Relevant(delivery);
      case "EV-03": return this.criteriaPending(reference(delivery, "criteriaId"));
      case "EV-04": return this.routeSwitchPending(reference(delivery, "routeSwitchId"));
      case "EV-05": return this.caveatsCurrent(reference(delivery, "cycleId"), reference(delivery, "round"));
      case "EV-06": return this.captureReads.specReady(delivery);
      case "EV-07": return this.captureReads.tasksReady(delivery);
      case "EV-08": return this.planCompletedWithoutReview(delivery);
      case "EV-09": return this.captureReads.directExecutionReady(delivery);
      case "EV-10": return this.reviewApproved(reference(delivery, "cycleId"));
      case "EV-12": return this.operationFailed(reference(delivery, "operationId"));
      case "EV-13": return this.sessionLaunchFailed(reference(delivery, "sessionId"));
      case "EV-14": return this.planPaused(reference(delivery, "planRunId"));
      case "EV-15": return this.reviewFailed(reference(delivery, "cycleId"));
      case "EV-16": return this.publicationBlocked(reference(delivery, "publicationId"), delivery.taskId);
      case "EV-17": return this.channelReads.qaApproved(reference(delivery, "cycleId"), delivery.taskId);
      case "EV-18": return this.channelReads.qaState(reference(delivery, "cycleId"), "caveats");
      case "EV-19": return this.channelReads.qaState(reference(delivery, "cycleId"), "failed");
      case "EV-20": return this.channelReads.sessionEventCurrent(reference(delivery, "sessionId"), delivery.taskId, LIMIT_STOPPED_STATUSES);
      case "EV-21": return this.channelReads.sessionEventCurrent(reference(delivery, "sessionId"), delivery.taskId, ["interrupted"]);
      case "EV-22": return this.channelReads.manualTestGuideCurrent(reference(delivery, "guideId"), delivery.taskId);
      case "EV-23": return this.executionReviewReads.approved(reference(delivery, "reviewId"));
      case "EV-24": return this.executionReviewReads.blocked(reference(delivery, "reviewId"), reference(delivery, "round"));
      case "EV-25": return this.channelReads.regressionApproved(reference(delivery, "cycleId"), delivery.taskId);
      case "EV-26": return this.channelReads.regressionState(reference(delivery, "cycleId"), "caveats", reference(delivery, "round"));
      case "EV-27": return this.channelReads.regressionState(reference(delivery, "cycleId"), "failed", reference(delivery, "round"));
      default: return false;
    }
  }
  private async decisionPending(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskPlanningDecisions.id }).from(taskPlanningDecisions).where(and(eq(taskPlanningDecisions.id, id), eq(taskPlanningDecisions.status, "review"))).limit(1); return Boolean(row); }
  private async sessionAsking(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.id, id), eq(taskTerminalSessions.status, "asking"))).limit(1); return Boolean(row); }
  private async criteriaPending(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskAcceptanceCriteria.id }).from(taskAcceptanceCriteria).where(and(eq(taskAcceptanceCriteria.id, id), eq(taskAcceptanceCriteria.status, "pending"))).limit(1); return Boolean(row); }
  private async routeSwitchPending(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskRouteSwitches.id }).from(taskRouteSwitches).where(and(eq(taskRouteSwitches.id, id), eq(taskRouteSwitches.status, "pending"))).limit(1); return Boolean(row); }
  private async caveatsCurrent(id: unknown, round: unknown) {
    if (typeof id !== "string" || typeof round !== "number") return false;
    const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, id), eq(taskReviewCycles.state, "caveats"), eq(taskReviewCycles.round, round))).limit(1);
    return Boolean(row);
  }
  private async planCompleted(id: unknown) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskSessionPlanRuns.id }).from(taskSessionPlanRuns).where(and(eq(taskSessionPlanRuns.id, id), eq(taskSessionPlanRuns.state, "completed"))).limit(1);
    return Boolean(row);
  }
  private async planCompletedWithoutReview(delivery: NotificationDelivery) {
    return await this.planCompleted(reference(delivery, "planRunId")) && !await this.captureReads.reviewStarted(delivery);
  }
  private async reviewApproved(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, id), eq(taskReviewCycles.state, "approved"))).limit(1); return Boolean(row); }
  private async operationFailed(id: unknown) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskOperations.id, taskId: taskOperations.taskId }).from(taskOperations).where(and(eq(taskOperations.id, id), eq(taskOperations.state, "failed"))).limit(1);
    if (!row) return false;
    const [task] = await this.database.select({ operationId: tasks.planningOperationId }).from(tasks).where(eq(tasks.id, row.taskId)).limit(1);
    return task?.operationId === id;
  }
  private async sessionLaunchFailed(id: unknown) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskTerminalSessions.id, taskId: taskTerminalSessions.taskId, openedAt: taskTerminalSessions.openedAt }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.id, id), eq(taskTerminalSessions.status, "launch_failed"))).limit(1);
    if (!row) return false;
    const [newSession] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.taskId, row.taskId), ne(taskTerminalSessions.id, id), gt(taskTerminalSessions.openedAt, row.openedAt))).limit(1);
    return !newSession;
  }
  private async planPaused(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskSessionPlanRuns.id }).from(taskSessionPlanRuns).where(and(eq(taskSessionPlanRuns.id, id), eq(taskSessionPlanRuns.state, "paused"))).limit(1); return Boolean(row); }
  private async reviewFailed(id: unknown) { if (typeof id !== "string") return false; const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, id), eq(taskReviewCycles.state, "failed"))).limit(1); return Boolean(row); }
  private async publicationBlocked(id: unknown, taskId: string) {
    if (typeof id !== "string") return false;
    const [row] = await this.database.select({ id: taskPublications.id, startedAt: taskPublications.startedAt }).from(taskPublications).where(and(eq(taskPublications.id, id), eq(taskPublications.state, "blocked"))).limit(1);
    if (!row) return false;
    const [newPublication] = await this.database.select({ id: taskPublications.id }).from(taskPublications).where(and(eq(taskPublications.taskId, taskId), ne(taskPublications.id, id), eq(taskPublications.state, "publishing"), gt(taskPublications.startedAt, row.startedAt))).limit(1);
    return !newPublication;
  }
}
