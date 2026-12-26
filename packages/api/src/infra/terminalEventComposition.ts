import { ArtifactCaptureService } from "../application/services/terminal/artifactCaptureService";
import { ConsoleTerminalLog } from "../application/services/terminal/terminalLaunchLog";
import type { SessionSettingsRemover } from "../application/terminal/sessionSettings";
import { TerminalEventController } from "../controllers/terminalEventController";
import { requireDatabase } from "./database/client";
import { DrizzleArtifactCaptureDao } from "./database/dao/artifacts/drizzleArtifactCaptureDao";
import { DrizzleTerminalEventDao } from "./database/dao/terminal/drizzleTerminalEventDao";
import { FileSessionSettingsRemover } from "./terminal/fileSessionSettingsRemover";
import { FsCheckoutFileReader } from "./terminal/fsCheckoutFileReader";
import { GitCheckoutChangedFiles } from "./terminal/gitCheckoutChangedFiles";
import { createCaptureNotificationPoints } from "../application/services/notifications/captureNotificationPoints";
import { DrizzleNotificationCaptureFactsDao } from "./database/dao/notifications/drizzleNotificationCaptureFactsDao";
import { createWorkNotificationRecorderFor } from "./workNotificationComposition";
import { createWorkDocumentCapturePoints } from "./workDocumentComposition";

type Database = ReturnType<typeof requireDatabase>;
export type TerminalEventOverrides = { settings?: SessionSettingsRemover; env?: NodeJS.ProcessEnv; hostId?: string };

export function createTerminalEventController(database: Database, overrides: TerminalEventOverrides = {}) {
  const log = new ConsoleTerminalLog();
  const notifications = createCaptureNotificationPoints({ recorder: createWorkNotificationRecorderFor(database), facts: new DrizzleNotificationCaptureFactsDao(database), log: (event) => process.stderr.write(`${JSON.stringify(event)}\n`) });
  const capture = new ArtifactCaptureService({ dao: new DrizzleArtifactCaptureDao(database), reader: new FsCheckoutFileReader(), changes: new GitCheckoutChangedFiles(), log, notifications, documents: createWorkDocumentCapturePoints(database, overrides.hostId) });
  return new TerminalEventController({
    events: new DrizzleTerminalEventDao(database),
    settings: overrides.settings ?? new FileSessionSettingsRemover(overrides.env),
    capture,
    log,
  });
}

export function createProductionTerminalEventController() {
  return createTerminalEventController(requireDatabase());
}
