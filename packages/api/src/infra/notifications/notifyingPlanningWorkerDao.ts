import { eq } from "drizzle-orm";
import type { PlanningClaim, PlanningFailure, PlanningRequeue, PlanningSettlement, TaskPlanningWorkerDao } from "../../application/database/dao/taskPlanningWorkerDao";
import type { WorkNotificationRecorder } from "../../application/services/notifications/workNotificationRecorder";
import type { Database } from "../database/client";
import { taskPlanningDecisions } from "../database/schema";

type Dependencies = { inner: TaskPlanningWorkerDao; notifications: WorkNotificationRecorder; database: Database };

export class NotifyingPlanningWorkerDao implements TaskPlanningWorkerDao {
  constructor(private readonly deps: Dependencies) {}
  claim(workerId: string) { return this.deps.inner.claim(workerId); }
  heartbeat(claim: PlanningClaim) { return this.deps.inner.heartbeat(claim); }
  sessionActive(claim: PlanningClaim) { return this.deps.inner.sessionActive(claim); }
  input(claim: PlanningClaim) { return this.deps.inner.input(claim); }
  requeue(input: PlanningRequeue) { return this.deps.inner.requeue(input); }
  async complete(input: PlanningSettlement) {
    await this.deps.inner.complete(input);
    const { claim } = input;
    const decisionId = await this.decisionIdOf(claim.operationId);
    if (decisionId) await this.deps.notifications.record({ code: "EV-01", projectId: claim.projectId, taskId: claim.taskId, occurrence: decisionId, refs: { decisionId } });
  }
  private async decisionIdOf(operationId: string) {
    try {
      const [decision] = await this.deps.database.select({ id: taskPlanningDecisions.id }).from(taskPlanningDecisions).where(eq(taskPlanningDecisions.operationId, operationId)).limit(1);
      return decision?.id ?? null;
    } catch {
      return null;
    }
  }
  async fail(input: PlanningFailure) {
    await this.deps.inner.fail(input);
    const { claim } = input;
    await this.deps.notifications.record({ code: "EV-12", projectId: claim.projectId, taskId: claim.taskId, occurrence: claim.operationId, refs: { operationId: claim.operationId } });
  }
}
