import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { PublicationWorktreeCleanup } from "../application/services/publication/publicationWorktreeCleanup";
import { SessionFolderService } from "../application/services/worktrees/sessionFolderService";
import { WorktreeChoiceService } from "../application/services/worktrees/worktreeChoiceService";
import { ConsoleWorktreeLog, type WorktreeLog } from "../application/services/worktrees/worktreeLog";
import { WorktreeChoiceController } from "../controllers/worktreeChoiceController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { createPublicationStageLoader, createWorktreeRemovalService } from "./publicationStageComposition";
import { ExecGitCheckoutInspector } from "./terminal/execGitCheckoutInspector";
import { GitWorktreeManager } from "./worktrees/gitWorktreeManager";

export type WorktreeOverrides = { workAuthorization?: Pick<WorkAuthorization, "requireOperate">; now?: () => Date; log?: WorktreeLog };

export function createSessionFolderService(database: Database) {
  return new SessionFolderService({ choices: new DrizzleWorktreeChoiceDao(database), worktrees: new GitWorktreeManager(new ExecGitCheckoutInspector()) });
}

function createWorktreeChoiceService(database: Database, overrides: WorktreeOverrides) {
  const removal = createWorktreeRemovalService(database);
  return new WorktreeChoiceService({ choices: new DrizzleWorktreeChoiceDao(database), plannings: new DrizzleTerminalSessionDao(database), removal, log: overrides.log ?? new ConsoleWorktreeLog(), clock: overrides.now });
}

export function createWorktreeController(database: Database, overrides: WorktreeOverrides = {}) {
  const choices = createWorktreeChoiceService(database, overrides);
  return new WorktreeChoiceController({ authorization: overrides.workAuthorization ?? createWorkAuthorization(database), choices, stages: createPublicationStageLoader(database) });
}

export function createPublicationWorktreeCleanup(database: Database, overrides: WorktreeOverrides = {}) {
  const log = overrides.log ?? new ConsoleWorktreeLog();
  return new PublicationWorktreeCleanup({ stages: createPublicationStageLoader(database), worktrees: createWorktreeChoiceService(database, { ...overrides, log }), log });
}

export function createProductionWorktreeController() {
  return createWorktreeController(requireDatabase());
}
