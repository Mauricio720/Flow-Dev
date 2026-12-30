import { PublicationService } from "../application/services/publication/publicationService";
import { ConsolePublicationLog } from "../application/services/publication/publicationLog";
import { PublicationController } from "../controllers/publicationController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase } from "./database/client";
import type { Database } from "./database/client";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { GitBranchOrigin } from "./worktrees/gitBranchOrigin";
import { GitCheckoutBranchPreparer } from "./worktrees/gitCheckoutBranchPreparer";
import { createPublicationStageLoader } from "./publicationStageComposition";
import { createTerminalLauncher } from "./terminalComposition";
import { createWorkNotificationRecorderFor } from "./workNotificationComposition";
import { machineIdentity } from "./terminal/machineIdentity";
import { WorkMachineClaims } from "../application/services/machines/workMachineClaims";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import { ConsoleWorkMachineLog } from "../application/services/machines/workMachineLog";
import { createMachineBoundAuthorization } from "./machineComposition";
import type { SessionContextBuilder } from "../application/terminal/sessionContext";
import type { ToolLocator } from "../application/terminal/toolLocator";
import { ManualStartGuard } from "../application/services/automation/manualStartGuard";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import { createWorkBaseService } from "./workBaseComposition";
import { PublicationBaseCheck } from "../application/services/publication/publicationBaseCheck";

type PublicationOverrides = { now?: () => Date; hostId?: string; workAuthorization?: ReturnType<typeof createWorkAuthorization>; env?: NodeJS.ProcessEnv; tools?: ToolLocator; context?: SessionContextBuilder };

export function createPublicationController(database: Database, overrides: PublicationOverrides = {}) {
  const hostId = overrides.hostId ?? machineIdentity();
  const service = createPublicationService(database, overrides);
  return new PublicationController({ service, authorization: createMachineBoundAuthorization(database, { hostId, authorization: overrides.workAuthorization }), manualStart: new ManualStartGuard(new DrizzleAutomationDao(database)) });
}

export function createPublicationService(database: Database, overrides: PublicationOverrides = {}) {
  const now = overrides.now ?? (() => new Date());
  const hostId = overrides.hostId ?? machineIdentity();
  const publications = new DrizzlePublicationDao(database);
  const sessions = new DrizzleTerminalSessionDao(database);
  const log = new ConsolePublicationLog();
  return new PublicationService({ stageLoader: createPublicationStageLoader(database, hostId), publications, branches: new GitCheckoutBranchPreparer(), origins: new GitBranchOrigin(), launcher: createTerminalLauncher(database, { now, hostId, env: overrides.env, tools: overrides.tools, context: overrides.context }), hasActiveSessionAtPath: (path) => sessions.hasActiveSessionAtPath({ path, hostId }), logStarted: (event) => log.started(event), logFinished: (event) => log.finished(event), hostId, machineClaims: new WorkMachineClaims(new DrizzleWorkMachineDao(database, new ConsoleWorkMachineLog())), now, notifications: createWorkNotificationRecorderFor(database), baseCheck: new PublicationBaseCheck(createWorkBaseService(database, hostId)) });
}

export function createProductionPublicationController() {
  return createPublicationController(requireDatabase());
}
