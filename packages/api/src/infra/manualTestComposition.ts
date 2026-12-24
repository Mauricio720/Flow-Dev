import { stat } from "node:fs/promises";
import { ManualTestController } from "../controllers/manualTestController";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleManualTestGuideDao } from "./database/dao/drizzleManualTestGuideDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { createPublicationStageLoader } from "./publicationStageComposition";
import { ConsoleSessionLog } from "../application/services/terminal/sessionLog";
import { GnomeDesktopTestLauncher } from "./manual-test/gnomeDesktopTestLauncher";
import { RecordingDesktopTestLauncher } from "./manual-test/recordingDesktopTestLauncher";
import { createMachineBoundAuthorization } from "./machineComposition";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { machineIdentity } from "./terminal/machineIdentity";

export function createManualTestController(database: Database = requireDatabase(), hostId = machineIdentity(), workAuthorization = createWorkAuthorization(database)) {
  return new ManualTestController({ guides: new DrizzleManualTestGuideDao(database), authorization: createMachineBoundAuthorization(database, { hostId, authorization: workAuthorization }), worktrees: new DrizzleWorktreeChoiceDao(database), stages: createPublicationStageLoader(database, hostId), launcher: desktopTestLauncher(), folderExists: isDirectory, log: new ConsoleSessionLog() });
}

function desktopTestLauncher() {
  const logFile = process.env.FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG;
  return logFile ? new RecordingDesktopTestLauncher(logFile) : new GnomeDesktopTestLauncher();
}

async function isDirectory(folder: string) {
  return stat(folder).then((entry) => entry.isDirectory(), () => false);
}

export function createProductionManualTestController() {
  return createManualTestController();
}
