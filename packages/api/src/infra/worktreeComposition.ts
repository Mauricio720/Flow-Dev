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
import { GitRemoteBranchReader } from "./worktrees/gitRemoteBranchReader";
import { GitBaseBranchSource } from "./worktrees/gitBaseBranchSource";
import { GitWorktreeStartPoint } from "./worktrees/gitWorktreeStartPoint";
import { DrizzleBaseIntegrationDao } from "./database/dao/worktrees/drizzleBaseIntegrationDao";
import { GitWorktreeTransferPreparer } from "./worktrees/gitWorktreeTransferPreparer";
import { machineIdentity } from "./terminal/machineIdentity";
import { createMachineBoundAuthorization } from "./machineComposition";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";

export type WorktreeOverrides = { workAuthorization?: Pick<WorkAuthorization, "requireOperate">; now?: () => Date; log?: WorktreeLog; hostId?: string };

export function createSessionFolderService(database: Database) {
  const inspector = new ExecGitCheckoutInspector();
  const baseSource = new GitBaseBranchSource();
  return new SessionFolderService({ choices: new DrizzleWorktreeChoiceDao(database), worktrees: new GitWorktreeManager(inspector), remote: new GitRemoteBranchReader(), transfer: new GitWorktreeTransferPreparer(inspector), startPoints: new GitWorktreeStartPoint(baseSource), integrations: new DrizzleBaseIntegrationDao(database) });
}

function createWorktreeChoiceService(database: Database, overrides: WorktreeOverrides) {
  const removal = createWorktreeRemovalService(database);
  return new WorktreeChoiceService({ choices: new DrizzleWorktreeChoiceDao(database), plannings: new DrizzleTerminalSessionDao(database), removal, log: overrides.log ?? new ConsoleWorktreeLog(), clock: overrides.now });
}

export function createWorktreeController(database: Database, overrides: WorktreeOverrides = {}) {
  const choices = createWorktreeChoiceService(database, overrides);
  const hostId = overrides.hostId ?? machineIdentity();
  return new WorktreeChoiceController({ authorization: createMachineBoundAuthorization(database, { authorization: overrides.workAuthorization ?? createWorkAuthorization(database), hostId }), choices, stages: createPublicationStageLoader(database, hostId) });
}

export function createPublicationWorktreeCleanup(database: Database, overrides: WorktreeOverrides = {}) {
  const log = overrides.log ?? new ConsoleWorktreeLog();
  return new PublicationWorktreeCleanup({ stages: createPublicationStageLoader(database, overrides.hostId ?? machineIdentity()), worktrees: createWorktreeChoiceService(database, { ...overrides, log }), automations: new DrizzleAutomationDao(database), log });
}

export function createProductionWorktreeController() {
  return createWorktreeController(requireDatabase());
}
