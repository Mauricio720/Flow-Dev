import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { CHECKOUT_MODE, WORKTREE_MODE } from "../../worktrees/worktreeChoice";
import type { WorktreeEnsureResult, WorktreeInspection, WorktreeManager, WorktreeTarget } from "../../worktrees/worktreeManager";
import type { VerifiedCheckout } from "../projects/localCheckoutService";
import { RemoteBranchStart, type RemoteBranchStartDeps } from "./remoteBranchStart";
import { TaskError } from "../tasks/taskErrors";
import { effectiveChoice, previewStateOf, requireOpenWork, worktreeTargetOf, type WorktreePreviewState } from "./worktreeRules";

export type SessionFolderDeps = { choices: Pick<WorktreeChoiceDao, "state">; worktrees: WorktreeManager } & Pick<RemoteBranchStartDeps, "remote" | "transfer">;
export type SessionFolderInput = { taskId: string; issueNumber: number; repository: string; checkout: VerifiedCheckout; acceptHeadBase: boolean };
export type SessionFolderPreviewInput = Pick<SessionFolderInput, "taskId" | "issueNumber" | "repository"> & { checkout: VerifiedCheckout | null };
export type WorktreePreviewFolder = { mode: typeof WORKTREE_MODE; path: string; branch: string | null; detachedSha: string | null; state: WorktreePreviewState; dirty: boolean; busyPath: string | null };
export type WorktreePreview = { mode: null } | { mode: typeof CHECKOUT_MODE } | WorktreePreviewFolder;

function problemError(result: Exclude<WorktreeEnsureResult, { kind: "ready" }>, target: WorktreeTarget) {
  if (result.kind === "conflict") return new TaskError("worktree_folder_conflict", { path: target.path });
  if (result.kind === "branch_busy") return new TaskError("worktree_branch_busy", { branch: target.branch, path: result.busyPath });
  return new TaskError("worktree_failed", { path: target.path });
}

function previewFolder(target: WorktreeTarget, inspection: WorktreeInspection, state: WorktreePreviewState): WorktreePreviewFolder {
  const ready = inspection.kind === "ready" ? inspection : null;
  const busyPath = inspection.kind === "branch_busy" ? inspection.busyPath : null;
  return { mode: WORKTREE_MODE, path: target.path, branch: ready ? ready.branch : target.branch, detachedSha: ready?.detachedSha ?? null, state, dirty: ready?.dirty ?? false, busyPath };
}

export class SessionFolderService {
  private readonly remoteStart: RemoteBranchStart;

  constructor(private readonly deps: SessionFolderDeps) {
    this.remoteStart = new RemoteBranchStart(deps);
  }

  async resolve(input: SessionFolderInput): Promise<VerifiedCheckout> {
    const state = await this.deps.choices.state(input.taskId);
    requireOpenWork(state);
    const choice = effectiveChoice(state);
    if (choice.mode === null) throw new TaskError("worktree_choice_required");
    if (choice.mode === CHECKOUT_MODE) return input.checkout;
    const target = worktreeTargetOf(input.checkout.path, input.issueNumber);
    await this.remoteStart.prepare(target, input);
    const result = await this.deps.worktrees.ensure(target);
    if (result.kind !== "ready") throw problemError(result, target);
    return { path: result.path, branch: result.branch, detachedSha: result.detachedSha, dirty: result.dirty };
  }

  async preview(input: SessionFolderPreviewInput): Promise<WorktreePreview | null> {
    if (!input.checkout) return null;
    const choice = effectiveChoice(await this.deps.choices.state(input.taskId));
    if (choice.mode === null) return { mode: null };
    if (choice.mode === CHECKOUT_MODE) return { mode: CHECKOUT_MODE };
    const target = worktreeTargetOf(input.checkout.path, input.issueNumber);
    const inspection = await this.deps.worktrees.inspect(target);
    const found = await this.remoteStart.lookup(target, input.repository, inspection);
    return previewFolder(target, inspection, previewStateOf(inspection, choice.locked, found));
  }
}
