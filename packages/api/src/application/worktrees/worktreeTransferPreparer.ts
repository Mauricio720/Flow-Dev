import type { WorktreeTarget } from "./worktreeManager";

export type TransferPreparation = { kind: "ready"; path: string } | { kind: "diverged" | "behind_dirty" | "folder_conflict" | "branch_busy"; path: string } | { kind: "failed" };
export type TransferSource = { kind: "remote"; ref: string } | { kind: "local_or_head" };

export interface WorktreeTransferPreparer {
  prepare(input: { target: WorktreeTarget; source: TransferSource }): Promise<TransferPreparation>;
}
