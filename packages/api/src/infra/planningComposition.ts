import { PlanningService } from "../application/services/tasks/planningService";
import { TaskPlanningController } from "../controllers/taskPlanningController";
import { TaskPlanningWorkerController } from "../controllers/taskPlanningWorkerController";
import { requireDatabase } from "./database/client";
import { DrizzleTaskPlanningDao } from "./database/dao/tasks/drizzleTaskPlanningDao";
import { DrizzleTaskPlanningWorkerDao } from "./database/dao/tasks/drizzleTaskPlanningWorkerDao";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import type { AgentExecutionDeps } from "./agents/agentExecution";
import { LocalPlanningGateway } from "./planning/localPlanningGateway";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { NotifyingPlanningWorkerDao } from "./notifications/notifyingPlanningWorkerDao";
import { createWorkNotificationRecorderFor } from "./workNotificationComposition";

export function createProductionTaskPlanningController() {
  const database = requireDatabase();
  return new TaskPlanningController(new PlanningService(new DrizzleTaskPlanningDao(database)), createWorkAuthorization(database));
}

export function createPlanningWorkerController(database: ReturnType<typeof requireDatabase>, agents: AgentExecutionDeps) {
  const claims = new NotifyingPlanningWorkerDao({ inner: new DrizzleTaskPlanningWorkerDao(database), notifications: createWorkNotificationRecorderFor(database), database });
  return new TaskPlanningWorkerController(claims, createRepositoryAccessService(database), new LocalPlanningGateway(agents), undefined, undefined, createWorkAuthorization(database));
}
