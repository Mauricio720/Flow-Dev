import { WorkCodeService } from "../application/services/worktrees/workCodeService";
import type { Database } from "./database/client";
import { stageTaskReader } from "./publicationStageComposition";
import { GitBaseBranchUpdater } from "./worktrees/gitBaseBranchUpdater";
import { GitBranchOrigin } from "./worktrees/gitBranchOrigin";
import { GitRemoteBranchReader } from "./worktrees/gitRemoteBranchReader";
import { GitCodeFingerprint } from "./worktrees/gitCodeFingerprint";
import { machineIdentity } from "./terminal/machineIdentity";

export function createWorkCodeService(database: Database, hostId = machineIdentity()) {
  return new WorkCodeService(stageTaskReader(database, hostId), new GitCodeFingerprint(), new GitBaseBranchUpdater(new GitBranchOrigin(), new GitRemoteBranchReader()));
}
