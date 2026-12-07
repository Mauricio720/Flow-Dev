import { access } from "node:fs/promises";
import type { WorktreeRemoveResult, WorktreeRemoval, WorktreeTarget } from "../../application/worktrees/worktreeManager";
import { runGit } from "../terminal/gitCommands";
import { runProjectCleanup } from "./worktreeProjectCleanup";

export async function inspectWorktreeRemoval(target: WorktreeTarget): Promise<WorktreeRemoval> {
  if (!(await exists(target.path))) return { kind: "blocked", reason: "missing" };
  const status = await runGit(target.path, ["status", "--porcelain"]);
  if (!status.ok) return { kind: "blocked", reason: "missing" };
  if (status.stdout.trim()) return { kind: "blocked", reason: "dirty" };
  const upstream = await runGit(target.path, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
  if (!upstream.ok) return { kind: "blocked", reason: "no_upstream" };
  const remoteRef = upstream.stdout.trim();
  const [remote, ...branchParts] = remoteRef.split("/");
  const remoteBranch = branchParts.join("/");
  const existsRemote = await runGit(target.path, ["ls-remote", "--exit-code", "--heads", remote!, `refs/heads/${remoteBranch}`]);
  if (!existsRemote.ok) return { kind: "blocked", reason: existsRemote.exitCode === 2 ? "no_upstream" : "origin_unavailable" };
  const ahead = await runGit(target.path, ["rev-list", "--count", "@{u}..HEAD"]);
  if (!ahead.ok || Number(ahead.stdout.trim()) > 0) return { kind: "blocked", reason: "unpushed" };
  return { kind: "removable" };
}

export async function removeGitWorktree(target: WorktreeTarget): Promise<WorktreeRemoveResult> {
  const check = await inspectWorktreeRemoval(target);
  if (check.kind === "blocked") return { kind: "refused", gitReason: check.reason };
  const cleanup = await runProjectCleanup(target.path);
  const cleanupFailure = cleanup.kind === "failed" ? { cleanupFailure: cleanup.reason } : {};
  const removed = await runGit(target.checkoutRoot, ["worktree", "remove", target.path]);
  if (!removed.ok) return { kind: "refused", gitReason: removed.stderr };
  const deleted = await runGit(target.checkoutRoot, ["branch", "-d", target.branch]);
  return deleted.ok ? { kind: "removed", branchDeleted: true, ...cleanupFailure } : { kind: "removed", branchDeleted: false, gitReason: deleted.stderr, ...cleanupFailure };
}

async function exists(path: string) {
  return access(path).then(() => true, () => false);
}
