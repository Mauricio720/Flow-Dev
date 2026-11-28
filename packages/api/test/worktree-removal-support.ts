import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GitWorktreeManager } from "../src/infra/worktrees/gitWorktreeManager";

const roots: string[] = [];
export const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
export const manager = new GitWorktreeManager({ inspect: async () => ({ kind: "missing" }) });

export async function cleanWorld() {
  const root = await mkdtemp(join(tmpdir(), "worktree-removal-"));
  roots.push(root);
  const checkoutRoot = join(root, "checkout");
  const bare = join(root, "origin.git");
  const path = join(root, "worktree");
  await mkdir(checkoutRoot);
  git(root, ["init", "--bare", "-q", bare]);
  git(checkoutRoot, ["init", "-q", "-b", "main"]);
  git(checkoutRoot, ["config", "user.email", "test@example.com"]);
  git(checkoutRoot, ["config", "user.name", "Test"]);
  await writeFile(join(checkoutRoot, "README.md"), "base\n");
  git(checkoutRoot, ["add", "README.md"]);
  git(checkoutRoot, ["commit", "-q", "-m", "base"]);
  git(checkoutRoot, ["remote", "add", "origin", bare]);
  git(checkoutRoot, ["push", "-q", "-u", "origin", "main"]);
  git(checkoutRoot, ["worktree", "add", "-q", "-b", "flow/issue-42", path, "HEAD"]);
  git(path, ["push", "-q", "-u", "origin", "flow/issue-42"]);
  return { checkoutRoot, path, bare, target: { checkoutRoot, path, branch: "flow/issue-42" } };
}

export async function cleanRoots() {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
}
