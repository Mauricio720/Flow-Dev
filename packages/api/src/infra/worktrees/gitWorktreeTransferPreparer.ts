import type { WorktreeTransferPreparer, TransferPreparation, TransferSource } from "../../application/worktrees/worktreeTransferPreparer";
import type { WorktreeTarget } from "../../application/worktrees/worktreeManager";
import type { GitCheckoutInspector } from "../../application/terminal/gitCheckoutInspector";
import { copyMissingEnvFiles } from "./worktreeEnvFiles";
import { addWorktree, addWorktreeFromRef } from "./worktreeGit";
import { GitWorktreeManager } from "./gitWorktreeManager";
import { runGit } from "../terminal/gitCommands";
import { worktreeBranchPosition } from "./worktreeBranchPosition";

export class GitWorktreeTransferPreparer implements WorktreeTransferPreparer {
  private readonly manager: GitWorktreeManager;

  constructor(inspector: GitCheckoutInspector) {
    this.manager = new GitWorktreeManager(inspector);
  }

  async prepare(input: { target: WorktreeTarget; source: TransferSource }): Promise<TransferPreparation> {
    const inspection = await this.manager.inspect(input.target);
    if (inspection.kind === "conflict") return { kind: "folder_conflict", path: input.target.path };
    if (inspection.kind === "branch_busy") return { kind: "branch_busy", path: inspection.busyPath };
    if (inspection.kind === "ready") return this.prepareExisting(input.target, input.source, inspection);
    return this.prepareMissing(input.target, input.source, inspection.branchExists);
  }

  private async prepareExisting(target: WorktreeTarget, source: TransferSource, folder: { kind: "ready"; path: string; branch: string | null; dirty: boolean }) {
    if (folder.branch !== target.branch) return { kind: "folder_conflict", path: folder.path } as const;
    if (source.kind === "remote") {
      const position = await worktreeBranchPosition(folder.path, "HEAD", source.ref);
      if (position === "diverged") return { kind: "diverged", path: folder.path } as const;
      if (position === "failed") return { kind: "failed" } as const;
      if (position === "behind" && folder.dirty) return { kind: "behind_dirty", path: folder.path } as const;
      if (position === "behind" && !(await runGit(folder.path, ["merge", "--ff-only", source.ref])).ok) return { kind: "failed" } as const;
    }
    return await this.copyEnvAndReady(target, folder.path);
  }

  private async prepareMissing(target: WorktreeTarget, source: TransferSource, branchExists: boolean) {
    const remoteRef = source.kind === "remote" ? source.ref : null;
    if (branchExists && remoteRef) {
      const local = await runGit(target.checkoutRoot, ["rev-parse", `refs/heads/${target.branch}`]);
      if (!local.ok) return { kind: "failed" } as const;
      const position = await worktreeBranchPosition(target.checkoutRoot, local.stdout.trim(), remoteRef);
      if (position === "diverged") return { kind: "diverged", path: target.path } as const;
      if (position === "failed") return { kind: "failed" } as const;
      if (position === "behind") {
        const moved = await runGit(target.checkoutRoot, ["update-ref", `refs/heads/${target.branch}`, remoteRef, local.stdout.trim()]);
        if (!moved.ok) return { kind: "failed" } as const;
      }
    }
    const created = remoteRef && !branchExists ? await addWorktreeFromRef({ root: target.checkoutRoot, path: target.path, branch: target.branch, ref: remoteRef }) : await addWorktree({ root: target.checkoutRoot, path: target.path, branch: target.branch, branchExists });
    return created ? this.copyEnvAndReady(target, target.path) : { kind: "failed" } as const;
  }

  private async copyEnvAndReady(target: WorktreeTarget, path: string) {
    if (!(await copyMissingEnvFiles(target.checkoutRoot, path).then(() => true, () => false))) return { kind: "failed" } as const;
    const final = await this.manager.inspect(target);
    return final.kind === "ready" ? { kind: "ready", path: final.path } as const : { kind: "failed" } as const;
  }
}
