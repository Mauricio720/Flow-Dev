import { AccountFailoverController } from "../src/controllers/accountFailoverController";
import { AssignedIssuesController } from "../src/controllers/assignedIssuesController";
import { TasksController } from "../src/controllers/tasksController";
import { createAccountFailoverService } from "../src/infra/agentAccountComposition";
import { createAssignedIssuesServices } from "../src/infra/assignedIssuesComposition";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { createManualTestController } from "../src/infra/manualTestComposition";
import { createAssignedIssuesRouter } from "../src/routers/assignedIssues";
import { createManualTestRouter } from "../src/routers/manualTest";
import { createTasksRouter } from "../src/routers/tasks";
import { createWorkAccountsRouter } from "../src/routers/workAccounts";
import { worldGateway } from "./operator-support";
import type { PlanningSetup } from "./planning-support";
import { HARNESS_APP_URL, HARNESS_NOW, workAuthorizationFor } from "./terminal-harness";
import { FailableContext, skillsFolder, temporaryFolder } from "./terminal-support";
import { machineControllers } from "./work-machine-controllers-support";

export type MachineRuntime = Awaited<ReturnType<typeof machineRuntime>>;

async function machineRuntime(setup: PlanningSetup, hostId: string) {
  const env = { XDG_STATE_HOME: await temporaryFolder("state-"), HOME: await temporaryFolder("home-"), BETTER_AUTH_URL: HARNESS_APP_URL, FLOW_DEV_SKILLS_DIR: await skillsFolder([]), FLOW_DEV_TERMINAL_ENABLED: "true" };
  await new DrizzleSessionHostDao(setup.database).beat({ hostId, workerId: `${hostId}-worker`, heartbeatAt: HARNESS_NOW });
  const { workAuthorization } = workAuthorizationFor(setup);
  return { setup, hostId, env, workAuthorization, context: new FailableContext(env), tools: { has: async () => true }, now: () => HARNESS_NOW };
}

function callerContext(setup: PlanningSetup, userId: string) {
  return { principal: { userId, sessionId: setup.sessionId }, requestId: "work-machine-test", responseHeaders: undefined };
}

function workReader(setup: PlanningSetup, hostId: string) {
  const services = createAssignedIssuesServices(setup.database, { hostId, gateway: worldGateway(setup.world), repositories: setup.repositoryAccess });
  return createAssignedIssuesRouter(new AssignedIssuesController(services));
}

export async function machineCallers(setup: PlanningSetup, hostId: string, userId = setup.ownerId) {
  const machine = await machineRuntime(setup, hostId);
  const { database } = setup;
  const { workAuthorization } = machine;
  const context = callerContext(setup, userId);
  const tasks = createTasksRouter(new TasksController(setup.taskDao, setup.repositoryAccess), undefined, machineControllers(machine));
  const failover = new AccountFailoverController(createAccountFailoverService(database, { hostId, authorization: workAuthorization }));
  return {
    tasks: tasks.createCaller(context),
    work: workReader(setup, hostId).createCaller(context),
    manualTest: createManualTestRouter(createManualTestController(database, hostId, workAuthorization)).createCaller(context),
    accounts: createWorkAccountsRouter(machineControllers(machine).workAccounts, undefined, failover).createCaller(context),
  };
}

export const scopeOfWork = (setup: PlanningSetup) => ({ projectId: setup.project.id, taskId: setup.taskId });
