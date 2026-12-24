import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import { TransferBranchPreparation } from "../application/services/machines/transferBranchSource";
import { TransferContextReader } from "../application/services/machines/transferContext";
import { ConsoleWorkMachineLog, type WorkTransferLog } from "../application/services/machines/workMachineLog";
import { WorkTransferPreviewService } from "../application/services/machines/workTransferPreview";
import { WorkTransferService } from "../application/services/machines/workTransferService";
import { LocalCheckoutService } from "../application/services/projects/localCheckoutService";
import { VerifiedCheckoutReader } from "../application/services/projects/verifiedCheckoutReader";
import type { RemoteBranchReader } from "../application/worktrees/remoteBranch";
import type { WorktreeTransferPreparer } from "../application/worktrees/worktreeTransferPreparer";
import { WorkMachineController } from "../controllers/workMachineController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase, type Database } from "./database/client";
import { DrizzleAccessDao } from "./database/dao/drizzleAccessDao";
import { DrizzleWorkMachineDao } from "./database/dao/machines/drizzleWorkMachineDao";
import { DrizzleWorkTransferDao } from "./database/dao/machines/drizzleWorkTransferDao";
import { DrizzleLocalCheckoutDao } from "./database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "./database/dao/projects/drizzleProjectDao";
import { DrizzleSessionHostDao } from "./database/dao/terminal/drizzleSessionHostDao";
import { DrizzleWorktreeChoiceDao } from "./database/dao/worktrees/drizzleWorktreeChoiceDao";
import { ExecGitCheckoutInspector } from "./terminal/execGitCheckoutInspector";
import { machineIdentity } from "./terminal/machineIdentity";
import { GitRemoteBranchReader } from "./worktrees/gitRemoteBranchReader";
import { GitWorktreeTransferPreparer } from "./worktrees/gitWorktreeTransferPreparer";
import { branchExists } from "./worktrees/worktreeGit";

export type WorkTransferOverrides = { hostId?: string; workAuthorization?: Pick<WorkAuthorization, "requireOperate" | "requireRead">; remote?: RemoteBranchReader; preparer?: WorktreeTransferPreparer; log?: WorkTransferLog };

function contextReader(database: Database, hostId: string) {
  const checkouts = new DrizzleLocalCheckoutDao(database, hostId);
  const projects = new DrizzleProjectDao(database);
  const verifier = new LocalCheckoutService({ checkouts, inspector: new ExecGitCheckoutInspector(), projects, permissions: new DrizzleAccessDao(database) });
  return new TransferContextReader({ choices: new DrizzleWorktreeChoiceDao(database), machines: new DrizzleWorkMachineDao(database), projects, checkouts: new VerifiedCheckoutReader({ checkouts, verifier }), hostId });
}

export function createWorkMachineController(database: Database, overrides: WorkTransferOverrides = {}) {
  const hostId = overrides.hostId ?? machineIdentity();
  const remote = overrides.remote ?? new GitRemoteBranchReader();
  const preparer = overrides.preparer ?? new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector());
  const shared = { context: contextReader(database, hostId), dao: new DrizzleWorkTransferDao(database), hosts: new DrizzleSessionHostDao(database), hostId };
  const transfers = new WorkTransferService({ ...shared, branch: new TransferBranchPreparation({ remote, preparer }), log: overrides.log ?? new ConsoleWorkMachineLog() });
  const previews = new WorkTransferPreviewService({ ...shared, remote, branchExists });
  return new WorkMachineController({ authorization: overrides.workAuthorization ?? createWorkAuthorization(database), previews, transfers });
}

export function createProductionWorkMachineController() {
  return createWorkMachineController(requireDatabase());
}
