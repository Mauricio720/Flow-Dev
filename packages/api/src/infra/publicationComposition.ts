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

export function createPublicationController(database: Database, now: () => Date = () => new Date()) {
  const publications = new DrizzlePublicationDao(database);
  const sessions = new DrizzleTerminalSessionDao(database);
  const log = new ConsolePublicationLog();
  const service = new PublicationService({ stageLoader: createPublicationStageLoader(database), publications, branches: new GitCheckoutBranchPreparer(), origins: new GitBranchOrigin(), launcher: createTerminalLauncher(database, { now }), hasActiveSessionAtPath: (path) => sessions.hasActiveSessionAtPath(path), logStarted: (event) => log.started(event), logFinished: (event) => log.finished(event), hostId: machineIdentity(), now, notifications: createWorkNotificationRecorderFor(database) });
  return new PublicationController({ service, authorization: createWorkAuthorization(database) });
}

export function createProductionPublicationController() {
  return createPublicationController(requireDatabase());
}
