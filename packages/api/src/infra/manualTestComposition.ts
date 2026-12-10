import { stat } from "node:fs/promises";
import { ManualTestController } from "../controllers/manualTestController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleManualTestGuideDao } from "./database/dao/drizzleManualTestGuideDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { createPublicationStageLoader } from "./publicationStageComposition";
import { ConsoleSessionLog } from "../application/services/terminal/sessionLog";
import { GnomeDesktopTestLauncher } from "./manual-test/gnomeDesktopTestLauncher";
import { RecordingDesktopTestLauncher } from "./manual-test/recordingDesktopTestLauncher";

export function createManualTestController(database: Database = requireDatabase()) {
  return new ManualTestController({ guides: new DrizzleManualTestGuideDao(database), authorization: createWorkAuthorization(database), worktrees: new DrizzleWorktreeChoiceDao(database), stages: createPublicationStageLoader(database), launcher: desktopTestLauncher(), folderExists: isDirectory, log: new ConsoleSessionLog() });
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
