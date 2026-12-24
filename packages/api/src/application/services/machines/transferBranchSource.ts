import type { RemoteBranchReader } from "../../worktrees/remoteBranch";
import type { WorktreeTarget } from "../../worktrees/worktreeManager";
import type { TransferPreparation, TransferSource, WorktreeTransferPreparer } from "../../worktrees/worktreeTransferPreparer";
import { TaskError } from "../tasks/taskErrors";
import { remoteUnavailableError } from "./machineErrorCatalog";

export type TransferBranchDeps = { remote: RemoteBranchReader; preparer: WorktreeTransferPreparer };
export type TransferBranchInput = { target: WorktreeTarget; repository: string; withoutRemote: boolean };

export class TransferBranchPreparation {
  constructor(private readonly deps: TransferBranchDeps) {}

  async prepare(input: TransferBranchInput) {
    const source = await this.source(input);
    const prepared = await this.deps.preparer.prepare({ target: input.target, source });
    if (prepared.kind !== "ready") throw preparationError(prepared, input.target);
  }

  private async source({ target, repository, withoutRemote }: TransferBranchInput): Promise<TransferSource> {
    const found = await this.deps.remote.lookup({ checkoutRoot: target.checkoutRoot, repository, branch: target.branch });
    if (found.kind === "unavailable") throw remoteUnavailableError(found.reason);
    if (found.kind === "missing") {
      if (!withoutRemote) throw new TaskError("machine_branch_missing", { branch: target.branch });
      return { kind: "local_or_head" };
    }
    const fetched = await this.deps.remote.fetch({ checkoutRoot: target.checkoutRoot, remote: found.remote, branch: target.branch });
    if (fetched.kind === "unavailable") throw remoteUnavailableError(fetched.reason);
    return { kind: "remote", ref: fetched.ref };
  }
}

function preparationError(result: Exclude<TransferPreparation, { kind: "ready" }>, target: WorktreeTarget) {
  if (result.kind === "failed") return new TaskError("worktree_failed", { path: target.path });
  if (result.kind === "folder_conflict") return new TaskError("worktree_folder_conflict", { path: result.path });
  if (result.kind === "branch_busy") return new TaskError("worktree_branch_busy", { branch: target.branch, path: result.path });
  return new TaskError("machine_branch_diverged", { path: result.path });
}
