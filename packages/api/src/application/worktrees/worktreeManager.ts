export type WorktreeTarget = { checkoutRoot: string; path: string; branch: string; startPoint?: string };
export type WorktreeFolder = { kind: "ready"; path: string; branch: string | null; detachedSha: string | null; dirty: boolean };
export type WorktreeConflict = { kind: "conflict" };
export type WorktreeBranchBusy = { kind: "branch_busy"; busyPath: string };
export type WorktreeMissing = { kind: "missing"; branchExists: boolean };
export type WorktreeFailure = { kind: "failed" };
export type WorktreeInspection = WorktreeFolder | WorktreeConflict | WorktreeBranchBusy | WorktreeMissing;
export type WorktreeEnsureResult = WorktreeFolder | WorktreeConflict | WorktreeBranchBusy | WorktreeFailure;
export type WorktreeRemoval = { kind: "removable" } | { kind: "blocked"; reason: "dirty" | "unpushed" | "no_upstream" | "origin_unavailable" | "missing" };
export type WorktreeRemoveResult = ({ kind: "removed"; branchDeleted: true } | { kind: "removed"; branchDeleted: false; gitReason: string }) & { cleanupFailure?: string } | { kind: "refused"; gitReason: string };

export interface WorktreeManager {
  inspect(target: WorktreeTarget): Promise<WorktreeInspection>;
  ensure(target: WorktreeTarget): Promise<WorktreeEnsureResult>;
  removal(target: WorktreeTarget): Promise<WorktreeRemoval>;
  remove(target: WorktreeTarget): Promise<WorktreeRemoveResult>;
}
