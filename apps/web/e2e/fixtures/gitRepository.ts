import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

export type TemporaryRepository = { path: string; github: string; cleanup: () => Promise<void> };

const COMMIT_IDENTITY = ["-c", "user.email=e2e@flow.test", "-c", "user.name=E2E"];

export function commitBase(path: string) {
  execFileSync("git", [...COMMIT_IDENTITY, "commit", "-q", "--allow-empty", "-m", "base"], { cwd: path });
}

export async function createGitRepository(remoteSlug: string): Promise<TemporaryRepository> {
  const base = await mkdtemp(join(tmpdir(), "e2e-clone-"));
  const path = join(base, "Área de trabalho", "shop");
  await mkdir(path, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: path });
  const remoteUrl = `git@github.com:${remoteSlug}.git`;
  const github = join(base, "github.git");
  execFileSync("git", ["init", "--bare", "-q", github]);
  execFileSync("git", ["remote", "add", "origin", remoteUrl], { cwd: path });
  execFileSync("git", ["config", `url.${github}.insteadOf`, remoteUrl], { cwd: path });
  return { path, github, cleanup: () => rm(base, { recursive: true, force: true }) };
}

export function currentBranch(repository: TemporaryRepository) {
  return git(repository.path, ["branch", "--show-current"]);
}

export function publishBase(repository: TemporaryRepository, branch = currentBranch(repository)) {
  git(repository.path, ["push", "-q", repository.github, `HEAD:refs/heads/${branch}`]);
}

export async function commitFile(repository: TemporaryRepository, fileName: string, content: string) {
  await mkdir(dirname(join(repository.path, fileName)), { recursive: true });
  await writeFile(join(repository.path, fileName), content);
  git(repository.path, ["add", fileName]);
  git(repository.path, ["commit", "-q", "-m", `base ${fileName}`]);
}

export async function advanceBase(repository: TemporaryRepository, fileName: string, content: string) {
  const branch = currentBranch(repository);
  const otherClone = join(dirname(repository.path), `base-${randomUUID()}`);
  git(dirname(repository.path), ["clone", "-q", "-b", branch, repository.github, otherClone]);
  await writeFile(join(otherClone, fileName), content);
  git(otherClone, ["add", fileName]);
  git(otherClone, ["commit", "-q", "-m", "base avança"]);
  git(otherClone, ["push", "-q", "origin", branch]);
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

export async function publishIssueBranch(repository: TemporaryRepository, issueNumber: number, fileName: string) {
  const branch = `flow/issue-${issueNumber}`;
  const otherMachineFolder = join(dirname(repository.path), "other-machine");
  git(repository.path, ["worktree", "add", "-q", "-b", branch, otherMachineFolder, "HEAD"]);
  await writeFile(join(otherMachineFolder, fileName), "feito na outra máquina\n");
  git(otherMachineFolder, ["add", fileName]);
  git(otherMachineFolder, ["commit", "-q", "-m", "trabalho da outra máquina"]);
  git(otherMachineFolder, ["push", "-q", repository.github, branch]);
  git(repository.path, ["worktree", "remove", otherMachineFolder]);
  git(repository.path, ["branch", "-q", "-D", branch]);
}
