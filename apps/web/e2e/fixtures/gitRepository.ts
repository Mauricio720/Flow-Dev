import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

export type TemporaryRepository = { path: string; cleanup: () => Promise<void> };

const COMMIT_IDENTITY = ["-c", "user.email=e2e@flow.test", "-c", "user.name=E2E"];

export function commitBase(path: string) {
  execFileSync("git", [...COMMIT_IDENTITY, "commit", "-q", "--allow-empty", "-m", "base"], { cwd: path });
}

export async function createGitRepository(remoteSlug: string): Promise<TemporaryRepository> {
  const base = await mkdtemp(join(tmpdir(), "e2e-clone-"));
  const path = join(base, "Área de trabalho", "shop");
  await mkdir(path, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: path });
  execFileSync("git", ["remote", "add", "origin", `git@github.com:${remoteSlug}.git`], { cwd: path });
  return { path, cleanup: () => rm(base, { recursive: true, force: true }) };
}

const PUBLISHED_REMOTE = "published";
const WORKTREE_FOLDER_SUFFIX = "-worktrees";

export type PublishedWorktree = { path: string; branch: string };

function git(cwd: string, args: string[]) {
  return execFileSync("git", [...COMMIT_IDENTITY, ...args], { cwd, encoding: "utf8" }).trim();
}

export async function addPublishedWorktree(repository: TemporaryRepository, issueNumber: number): Promise<PublishedWorktree> {
  const bare = join(dirname(repository.path), "published.git");
  const branch = `flow/issue-${issueNumber}`;
  const path = join(dirname(repository.path), `${basename(repository.path)}${WORKTREE_FOLDER_SUFFIX}`, `issue-${issueNumber}`);
  const origin = git(repository.path, ["branch", "--show-current"]);
  git(dirname(repository.path), ["init", "--bare", "-q", bare]);
  git(repository.path, ["remote", "add", PUBLISHED_REMOTE, bare]);
  git(repository.path, ["worktree", "add", "-q", "-b", branch, path, "HEAD"]);
  git(repository.path, ["config", `branch.${branch}.flowbase`, origin]);
  git(path, ["push", "-q", "-u", PUBLISHED_REMOTE, branch]);
  return { path, branch };
}
