import { runGit } from "../terminal/gitCommands";

export type BranchPosition = "equal" | "ahead" | "behind" | "diverged" | "failed";

async function ancestor(directory: string, older: string, newer: string) {
  const result = await runGit(directory, ["merge-base", "--is-ancestor", older, newer]);
  return result.ok ? true : result.exitCode === 1 ? false : null;
}

export async function worktreeBranchPosition(directory: string, local: string, remote: string): Promise<BranchPosition> {
  const [remoteIsAncestor, localIsAncestor] = await Promise.all([ancestor(directory, remote, local), ancestor(directory, local, remote)]);
  if (remoteIsAncestor === null || localIsAncestor === null) return "failed";
  if (remoteIsAncestor && localIsAncestor) return "equal";
  if (remoteIsAncestor) return "ahead";
  if (localIsAncestor) return "behind";
  return "diverged";
}
