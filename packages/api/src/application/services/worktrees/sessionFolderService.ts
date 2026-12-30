import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { CHECKOUT_MODE, WORKTREE_MODE } from "../../worktrees/worktreeChoice";
import type { WorktreeEnsureResult, WorktreeInspection, WorktreeManager, WorktreeTarget } from "../../worktrees/worktreeManager";
import type { WorktreeStartPointReader } from "../../worktrees/worktreeStartPoint";
import type { BaseIntegrationDao, NewBaseIntegration } from "../../database/dao/baseIntegrationDao";
import type { VerifiedCheckout } from "../projects/localCheckoutService";
import { RemoteBranchStart, type RemoteBranchStartDeps } from "./remoteBranchStart";
import { TaskError } from "../tasks/taskErrors";
import { effectiveChoice, previewStateOf, requireOpenWork, worktreeTargetOf, type WorktreePreviewState } from "./worktreeRules";

export type SessionFolderDeps = { choices: Pick<WorktreeChoiceDao, "state">; worktrees: WorktreeManager; startPoints?: WorktreeStartPointReader; integrations?: Pick<BaseIntegrationDao, "insert"> } & Pick<RemoteBranchStartDeps, "remote" | "transfer">;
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
    const inspection = await this.deps.worktrees.inspect(target);
    const startPoint = inspection.kind === "missing" && !inspection.branchExists ? await this.deps.startPoints?.read({ checkoutRoot: target.checkoutRoot, repository: input.repository }) : null;
    const result = await this.deps.worktrees.ensure({ ...target, startPoint: startPoint?.kind === "remote" ? startPoint.sha : undefined });
    if (result.kind !== "ready") throw problemError(result, target);
    if (inspection.kind === "missing" && !inspection.branchExists && startPoint) await this.recordStart(input.taskId, startPoint);
    return { path: result.path, branch: result.branch, detachedSha: result.detachedSha, dirty: result.dirty };
  }

  private async recordStart(taskId: string, startPoint: NonNullable<Awaited<ReturnType<WorktreeStartPointReader["read"]>>>) {
    if (!this.deps.integrations) return;
    const at = new Date();
    const record: NewBaseIntegration = { createdAt: at, finishedAt: at, taskId, cycleId: null, round: null, publicationId: null, moment: "start", baseBranch: startPoint.baseBranch, baseSha: startPoint.kind === "remote" ? startPoint.sha : null, result: startPoint.kind === "remote" ? "integrated" : startPoint.reason === "unavailable" ? "unavailable" : "kept_local", files: [], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: startPoint.kind === "local" ? startPoint.reason : null };
    await this.deps.integrations.insert(record).catch(() => null);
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
