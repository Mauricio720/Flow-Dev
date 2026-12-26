import { DrizzleExecutionReviewDao } from "./database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleReviewPlanningSource } from "./database/dao/review/drizzleReviewPlanningSource";
import { QaCycleService } from "../application/services/review/qaCycleService";
import { HeartbeatSessionServiceStatus } from "../application/services/terminal/sessionServiceStatus";
import { DrizzleReviewCycleDao } from "./database/dao/review/drizzleReviewCycleDao";
import { DrizzleReviewCycleWorkerDao } from "./database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleTerminalExecutionDao } from "./database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { REGISTERED_SESSION_AGENTS } from "./registeredSessionAgents";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase } from "./database/client";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { machineIdentity } from "./terminal/machineIdentity";
import { FileSessionContextBuilder } from "./terminal/fileSessionContextBuilder";
import { terminalPorts } from "./terminal/terminalPorts";
import { createGuard } from "./reviewComposition";
import { QaCycleController } from "../controllers/qaCycleController";
import { QaContentService } from "../application/services/review/qaContentService";
import { DrizzleQaContentDao } from "./database/dao/review/drizzleQaContentDao";
import { createMachineBoundAuthorization } from "./machineComposition";
import type { Database } from "./database/client";
import type { SessionContextBuilder } from "../application/terminal/sessionContext";
import type { ToolLocator } from "../application/terminal/toolLocator";
import { ManualStartGuard } from "../application/services/automation/manualStartGuard";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";

export type StageServiceOverrides = { env?: NodeJS.ProcessEnv; hostId?: string; now?: () => Date; tools?: ToolLocator; context?: SessionContextBuilder };

export function createQaService(database: Database, overrides: StageServiceOverrides = {}) {
  const env = overrides.env ?? process.env;
  const hostId = overrides.hostId ?? machineIdentity();
  const now = overrides.now ?? (() => new Date());
  const taskSets = new DrizzleTaskSetReadDao(database);
  const projects = new DrizzleProjectDao(database);
  const checkouts = new DrizzleLocalCheckoutDao(database, hostId);
  const catalog = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId, now });
  const guard = createGuard({ database, env, context: overrides.context ?? new FileSessionContextBuilder(env), checkouts, projects, catalog, tools: overrides.tools ?? terminalPorts(env).tools, now });
  return new QaCycleService({ cycles: new DrizzleReviewCycleDao(database), executionReviews: new DrizzleExecutionReviewDao(database), planning: new DrizzleReviewPlanningSource(database), sessions: new DrizzleTerminalExecutionDao(database), worker: new DrizzleReviewCycleWorkerDao(database), choices: new DrizzleWorktreeChoiceDao(database), projects, guard, agents: REGISTERED_SESSION_AGENTS, catalog, hostId });
}

export function createQaController(database = requireDatabase(), hostId = machineIdentity(), workAuthorization = createWorkAuthorization(database)) {
  const service = createQaService(database, { hostId });
  const taskSets = new DrizzleTaskSetReadDao(database);
  const content = new QaContentService(new DrizzleQaContentDao(database));
  return new QaCycleController({ service, content, repositories: createRepositoryAccessService(database), tasks: taskSets, authorization: createMachineBoundAuthorization(database, { hostId, authorization: workAuthorization }), manualStart: new ManualStartGuard(new DrizzleAutomationDao(database)) });
}

export function createProductionQaController() {
  return createQaController();
}
