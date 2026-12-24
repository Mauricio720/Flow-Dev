import type { RemoteBranchReader, RemoteFailure } from "../../worktrees/remoteBranch";
import type { WorktreeInspection, WorktreeManager, WorktreeTarget } from "../../worktrees/worktreeManager";
import type { WorktreeTransferPreparer } from "../../worktrees/worktreeTransferPreparer";
import { remoteUnavailableError } from "../machines/machineErrorCatalog";
import { TaskError } from "../tasks/taskErrors";

export type RemoteBranchStartDeps = { worktrees: Pick<WorktreeManager, "inspect">; remote: RemoteBranchReader; transfer: WorktreeTransferPreparer };
export type RemoteBranchStartInput = { repository: string; acceptHeadBase: boolean };

export class RemoteBranchStart {
  constructor(private readonly deps: RemoteBranchStartDeps) {}

  lookup(target: WorktreeTarget, repository: string, inspection: WorktreeInspection) {
    if (inspection.kind !== "missing" || inspection.branchExists) return null;
    return this.deps.remote.lookup({ checkoutRoot: target.checkoutRoot, repository, branch: target.branch });
  }

  async prepare(target: WorktreeTarget, input: RemoteBranchStartInput) {
    const found = await this.lookup(target, input.repository, await this.deps.worktrees.inspect(target));
    if (!found || found.kind === "missing") return;
    if (found.kind === "unavailable") return requireAcceptance(found.reason, input.acceptHeadBase);
    const fetched = await this.deps.remote.fetch({ checkoutRoot: target.checkoutRoot, remote: found.remote, branch: target.branch });
    if (fetched.kind === "unavailable") return requireAcceptance(fetched.reason, input.acceptHeadBase);
    const prepared = await this.deps.transfer.prepare({ target, source: { kind: "remote", ref: fetched.ref } });
    if (prepared.kind !== "ready") throw new TaskError("worktree_failed", { path: target.path });
  }
}

function requireAcceptance(reason: RemoteFailure, accepted: boolean) {
  if (!accepted) throw remoteUnavailableError(reason);
}
