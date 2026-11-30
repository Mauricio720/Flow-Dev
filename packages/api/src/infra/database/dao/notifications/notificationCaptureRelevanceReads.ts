import { and, eq, gt } from "drizzle-orm";
import type { NotificationDelivery } from "../../../../application/database/dao/notificationDeliveryDao";
import type { Database } from "../../client";
import { taskReviewCycles } from "../../schema/tasks/reviewCycles";
import { taskTerminalMessages } from "../../schema/tasks/sessionInteraction";
import { taskSessionPlanRuns } from "../../schema/tasks/sessionPlanRuns";
import { taskSessionPlans } from "../../schema/tasks/sessionPlans";
import { taskTerminalSessions } from "../../schema/tasks/terminal";

const USER_ROLE = "user";
const GENERATE_TASKS_PURPOSE = "generate_tasks";

export class NotificationCaptureRelevanceReads {
  constructor(private readonly database: Database) {}
  async specReady(delivery: NotificationDelivery) {
    return !await this.operatorMessaged(delivery) && !await this.generationStarted(delivery);
  }
  async tasksReady(delivery: NotificationDelivery) {
    return !await this.operatorMessaged(delivery) && !await this.planRunStarted(delivery);
  }
  async directExecutionReady(delivery: NotificationDelivery) {
    return !await this.operatorMessaged(delivery) && !await this.reviewStarted(delivery);
  }
  async reviewStarted(delivery: NotificationDelivery) {
    const [row] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.taskId, delivery.taskId!), gt(taskReviewCycles.startedAt, delivery.createdAt))).limit(1);
    return Boolean(row);
  }
  private async operatorMessaged(delivery: NotificationDelivery) {
    const sessionId = delivery.refs.sessionId;
    if (typeof sessionId !== "string") return true;
    const [row] = await this.database.select({ id: taskTerminalMessages.id }).from(taskTerminalMessages).where(and(eq(taskTerminalMessages.sessionId, sessionId), eq(taskTerminalMessages.role, USER_ROLE), gt(taskTerminalMessages.occurredAt, delivery.createdAt))).limit(1);
    return Boolean(row);
  }
  private async generationStarted(delivery: NotificationDelivery) {
    const [row] = await this.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(and(eq(taskTerminalSessions.taskId, delivery.taskId!), eq(taskTerminalSessions.purpose, GENERATE_TASKS_PURPOSE), gt(taskTerminalSessions.openedAt, delivery.createdAt))).limit(1);
    return Boolean(row);
  }
  private async planRunStarted(delivery: NotificationDelivery) {
    const [row] = await this.database.select({ id: taskSessionPlanRuns.id }).from(taskSessionPlanRuns).innerJoin(taskSessionPlans, eq(taskSessionPlans.id, taskSessionPlanRuns.planId)).where(and(eq(taskSessionPlans.taskId, delivery.taskId!), gt(taskSessionPlanRuns.createdAt, delivery.createdAt))).limit(1);
    return Boolean(row);
  }
}
