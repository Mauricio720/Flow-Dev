export type TransferBlockerKind = "session" | "plan" | "cycle" | "publication" | "guide" | "automation";
export type TransferBlocker = { kind: TransferBlockerKind; label: string };
export type TransferNotice = "interrupted_sessions" | "switches_to_worktree" | "accounts_reset";
export type TransferBranch = { name: string; remote: "found" | "missing" | "unavailable"; reason: string | null; localExists: boolean };

export type TransferPreview = {
  owner: { name: string; online: boolean; lastSeenAt: string | null };
  destination: { name: string; checkoutReady: boolean };
  blockers: TransferBlocker[];
  forceable: boolean;
  branch: TransferBranch;
  notices: TransferNotice[];
  version: number;
};

export type TransferInput = { projectId: string; taskId: string; version: number; force: boolean; withoutRemote: boolean };
