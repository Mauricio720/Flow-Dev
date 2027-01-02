import { ConsolePlanLog } from "../application/services/tasks-set/planLog";
import { TaskSetLoader } from "../application/services/tasks-set/taskSetLoader";
import type { HeartbeatSessionServiceStatus } from "../application/services/terminal/sessionServiceStatus";
import { SessionPurposeResolver } from "../application/services/terminal/sessionPurpose";
import type { requireDatabase } from "./database/client";
import { DrizzleTaskSetReadDao } from "./database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleExecutionPlanDao } from "./database/dao/plans/drizzleExecutionPlanDao";
import { DrizzleRecentSessionChoiceDao } from "./database/dao/terminal/drizzleRecentSessionChoiceDao";
import { DrizzleSessionControlDao } from "./database/dao/terminal/drizzleSessionControlDao";
import { REGISTERED_SESSION_AGENTS } from "./registeredSessionAgents";
import type { TerminalOverrides } from "./terminalComposition";

type Database = ReturnType<typeof requireDatabase>;

export function createPurposeResolver(database: Database, overrides: TerminalOverrides, catalog: HeartbeatSessionServiceStatus) {
  const taskSets = new DrizzleTaskSetReadDao(database);
  const log = new ConsolePlanLog();
  return new SessionPurposeResolver({ specs: taskSets, loader: new TaskSetLoader(taskSets, log), plans: new DrizzleExecutionPlanDao(database), controls: new DrizzleSessionControlDao(database), agents: overrides.agents ?? REGISTERED_SESSION_AGENTS, catalog, recentChoices: new DrizzleRecentSessionChoiceDao(database), log, now: overrides.now ?? (() => new Date()) });
}
