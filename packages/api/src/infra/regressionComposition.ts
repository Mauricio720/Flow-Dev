import { RegressionCycleController } from "../controllers/regressionCycleController";
import { RegressionContentService } from "../application/services/review/regressionContentService";
import { RegressionCycleService } from "../application/services/review/regressionCycleService";
import { HeartbeatSessionServiceStatus } from "../application/services/terminal/sessionServiceStatus";
import { requireDatabase } from "./database/client";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleExecutionReviewDao } from "./database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzleRegressionContentDao } from "./database/dao/review/drizzleRegressionContentDao";
import { DrizzleReviewCycleDao } from "./database/dao/review/drizzleReviewCycleDao";
import { DrizzleReviewCycleWorkerDao } from "./database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleReviewPlanningSource } from "./database/dao/review/drizzleReviewPlanningSource";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTerminalExecutionDao } from "./database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { REGISTERED_SESSION_AGENTS } from "./registeredSessionAgents";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { createGuard } from "./reviewComposition";
import { FileSessionContextBuilder } from "./terminal/fileSessionContextBuilder";
import { machineIdentity } from "./terminal/machineIdentity";
import { terminalPorts } from "./terminal/terminalPorts";
import { createWorkCodeService } from "./workCodeComposition";
import { createMachineBoundAuthorization } from "./machineComposition";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import type { Database } from "./database/client";
import type { StageServiceOverrides } from "./qaComposition";
import { ManualStartGuard } from "../application/services/automation/manualStartGuard";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";

export function createRegressionController(database = requireDatabase(), hostId = machineIdentity(), workAuthorization = createWorkAuthorization(database)) {
  const content = new RegressionContentService(new DrizzleRegressionContentDao(database));
  return new RegressionCycleController({ service: createRegressionService(database, { hostId }), content, repositories: createRepositoryAccessService(database), tasks: new DrizzleTaskSetReadDao(database), authorization: createMachineBoundAuthorization(database, { hostId, authorization: workAuthorization }), manualStart: new ManualStartGuard(new DrizzleAutomationDao(database)) });
}

export function createProductionRegressionController() {
  return createRegressionController();
}

export function createRegressionService(database: Database, overrides: StageServiceOverrides = {}) {
  const hostId = overrides.hostId ?? machineIdentity();
  const env = overrides.env ?? process.env;
  const now = overrides.now ?? (() => new Date());
  const projects = new DrizzleProjectDao(database);
  const checkouts = new DrizzleLocalCheckoutDao(database, hostId);
  const catalog = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId, now });
  const guard = createGuard({ database, env, context: overrides.context ?? new FileSessionContextBuilder(env), checkouts, projects, catalog, tools: overrides.tools ?? terminalPorts(env).tools, now });
  return new RegressionCycleService({ cycles: new DrizzleReviewCycleDao(database), executionReviews: new DrizzleExecutionReviewDao(database), planning: new DrizzleReviewPlanningSource(database), sessions: new DrizzleTerminalExecutionDao(database), worker: new DrizzleReviewCycleWorkerDao(database), choices: new DrizzleWorktreeChoiceDao(database), code: createWorkCodeService(database, hostId), projects, guard, agents: REGISTERED_SESSION_AGENTS, catalog, hostId });
}
