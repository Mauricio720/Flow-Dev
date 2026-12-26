import { AutomationConfigChecks } from "../application/services/automation/automationConfigChecks";
import { AutomationReadinessReader } from "../application/services/automation/automationReadiness";
import { HeartbeatSessionServiceStatus } from "../application/services/terminal/sessionServiceStatus";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import type { SessionContextBuilder } from "../application/terminal/sessionContext";
import type { ToolLocator } from "../application/terminal/toolLocator";
import { FileAgentAccountHome } from "./agents/fileAgentAccountHome";
import type { Database } from "./database/client";
import { DrizzleAgentAccountDao } from "./database/dao/agent-accounts/drizzleAgentAccountDao";
import { DrizzleTaskAgentAccountDao } from "./database/dao/agent-accounts/drizzleTaskAgentAccountDao";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleExecutionReviewDao } from "./database/dao/execution-review/drizzleExecutionReviewDao";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import { DrizzleExecutionPlanDao } from "./database/dao/plans/drizzleExecutionPlanDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { DrizzleCriteriaDao } from "./database/dao/terminal/drizzleCriteriaDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleTerminalExecutionDao } from "./database/dao/terminal/drizzleTerminalExecutionDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { stageTaskReader } from "./publicationStageComposition";
import { REGISTERED_SESSION_AGENTS } from "./registeredSessionAgents";
import { createGuard } from "./reviewComposition";
import { FileSessionContextBuilder } from "./terminal/fileSessionContextBuilder";
import { terminalPorts } from "./terminal/terminalPorts";
import { GitBranchOrigin } from "./worktrees/gitBranchOrigin";

export type AutomationCheckOverrides = { hostId: string; env?: NodeJS.ProcessEnv; now?: () => Date; tools?: ToolLocator; context?: SessionContextBuilder };

export function createAutomationChecks(database: Database, overrides: AutomationCheckOverrides) {
  const env = overrides.env ?? process.env;
  const { hostId } = overrides;
  const now = overrides.now ?? (() => new Date());
  const projects = new DrizzleProjectDao(database);
  const catalog = new HeartbeatSessionServiceStatus({ hosts: new DrizzleSessionHostDao(database), hostId, now, choices: new DrizzleTaskAgentAccountDao(database), accounts: new DrizzleAgentAccountDao(database), home: new FileAgentAccountHome(env) });
  const guard = createGuard({ database, env, context: overrides.context ?? new FileSessionContextBuilder(env), checkouts: new DrizzleLocalCheckoutDao(database, hostId), projects, catalog, tools: overrides.tools ?? terminalPorts(env).tools, now });
  const readiness = new AutomationReadinessReader({ planning: new DrizzleTerminalSessionDao(database), choices: new DrizzleWorktreeChoiceDao(database), machines: new DrizzleWorkMachineDao(database), publications: new DrizzlePublicationDao(database), sessions: new DrizzleTerminalExecutionDao(database), reviews: new DrizzleExecutionReviewDao(database), criteria: new DrizzleCriteriaDao(database), plans: new DrizzleExecutionPlanDao(database), taskSets: new TaskSetLoader(new DrizzleTaskSetReadDao(database)), service: catalog, hostId });
  const checks = new AutomationConfigChecks({ guard, agents: REGISTERED_SESSION_AGENTS, catalog, origins: new GitBranchOrigin(), tasks: { taskContext: stageTaskReader(database, hostId) }, projects });
  return { readiness, checks };
}
