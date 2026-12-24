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

type PublicationOverrides = { now?: () => Date; hostId?: string; workAuthorization?: ReturnType<typeof createWorkAuthorization> };

export function createPublicationController(database: Database, overrides: PublicationOverrides = {}) {
  const now = overrides.now ?? (() => new Date());
  const hostId = overrides.hostId ?? machineIdentity();
  const publications = new DrizzlePublicationDao(database);
  const sessions = new DrizzleTerminalSessionDao(database);
  const log = new ConsolePublicationLog();
  const service = new PublicationService({ stageLoader: createPublicationStageLoader(database, hostId), publications, branches: new GitCheckoutBranchPreparer(), origins: new GitBranchOrigin(), launcher: createTerminalLauncher(database, { now, hostId }), hasActiveSessionAtPath: (path) => sessions.hasActiveSessionAtPath({ path, hostId }), logStarted: (event) => log.started(event), logFinished: (event) => log.finished(event), hostId, machineClaims: new WorkMachineClaims(new DrizzleWorkMachineDao(database, new ConsoleWorkMachineLog())), now, notifications: createWorkNotificationRecorderFor(database) });
  return new PublicationController({ service, authorization: createMachineBoundAuthorization(database, { hostId, authorization: overrides.workAuthorization }) });
}

export function createProductionPublicationController() {
  return createPublicationController(requireDatabase());
}
