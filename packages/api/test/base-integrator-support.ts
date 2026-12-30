import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { vi } from "vitest";
import type { BaseBranchSource } from "../src/application/worktrees/baseBranchSource";
import { GitBaseIntegrator } from "../src/infra/worktrees/gitBaseIntegrator";
import { workTree } from "../src/infra/worktrees/gitWorkSnapshot";

export const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

export async function baseWorld() {
  const root = await mkdtemp(join(tmpdir(), "base-integrator-"));
  const path = join(root, "worktree");
  await mkdir(path);
  git(path, "init", "-q");
  git(path, "config", "user.name", "Flow Test");
  git(path, "config", "user.email", "flow@test.invalid");
  await writeFile(join(path, "README.md"), "base line\nsecond\n");
  await writeFile(join(path, "shared.txt"), "shared original\n");
  git(path, "add", "README.md", "shared.txt");
  git(path, "commit", "-q", "-m", "base");
  const head = git(path, "rev-parse", "HEAD");
  return { root, path, head, cleanup: () => rm(root, { recursive: true, force: true }) };
}

export function baseSource(sha: string): BaseBranchSource {
  return { async fetch() { return { kind: "fetched", ref: "refs/remotes/origin/main", sha }; } };
}

export async function divergentWorld(baseChange: (path: string) => Promise<unknown>, workChange?: (path: string) => Promise<unknown>) {
  const world = await baseWorld();
  git(world.path, "switch", "-q", "-c", "base");
  await baseChange(world.path);
  git(world.path, "add", "-A");
  git(world.path, "commit", "-q", "-m", "base change");
  const baseSha = git(world.path, "rev-parse", "HEAD");
  git(world.path, "switch", "-q", "--detach", world.head);
  git(world.path, "switch", "-q", "-c", "work");
  if (workChange) {
    await workChange(world.path);
    git(world.path, "add", "-A");
    git(world.path, "commit", "-q", "-m", "work change");
  }
  return { ...world, baseSha, branch: "work" };
}

type World = { root: string; path: string; branch: string; baseSha: string };

export function integratorFor(world: World, beforeApply?: () => Promise<void>) {
  return new GitBaseIntegrator(baseSource(world.baseSha), beforeApply);
}

export function targetFor(world: World) {
  return { checkoutRoot: world.root, path: world.path, branch: world.branch, repository: "acme/shop", baseBranch: "main", id: "integration-1" };
}

export function referenceFor(world: World, files: string[]) {
  return { id: "integration-1", checkoutRoot: world.root, path: world.path, branch: world.branch, baseSha: world.baseSha, files };
}

export async function folderState(path: string) {
  return { head: git(path, "rev-parse", "HEAD"), branch: git(path, "symbolic-ref", "--short", "HEAD"), status: git(path, "status", "--porcelain", "-uall"), tree: await workTree(path) };
}

export async function writeInto(root: string, file: string, content: string) {
  await mkdir(dirname(join(root, file)), { recursive: true });
  await writeFile(join(root, file), content);
}

export async function ignoreLocally(world: { root: string; path: string }, patterns: string) {
  await writeFile(join(world.root, "ignore"), patterns);
  git(world.path, "config", "core.excludesfile", join(world.root, "ignore"));
}

export function withoutGitIdentity(path: string) {
  vi.stubEnv("GIT_CONFIG_GLOBAL", "/dev/null");
  vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
  git(path, "config", "--unset", "user.name");
  git(path, "config", "--unset", "user.email");
}

export async function restorableWorld() {
  const world = await divergentWorld((path) => writeFile(join(path, "README.md"), "base conflict\nsecond\n"), (path) => writeFile(join(path, "README.md"), "work conflict\nsecond\n"));
  await writeFile(join(world.path, "local.txt"), "original\n");
  await writeFile(join(world.path, "removed.txt"), "remove me\n");
  await writeInto(world.path, "kept/inside.txt", "inside\n");
  await writeFile(join(world.path, ".gitignore"), "secret.key\n");
  git(world.path, "add", "local.txt", "removed.txt", "kept/inside.txt", ".gitignore");
  git(world.path, "commit", "-q", "-m", "support files");
  await ignoreLocally(world, ".env\n");
  await writeFile(join(world.path, ".env"), "secret\n");
  await writeFile(join(world.path, "secret.key"), "key\n");
  await writeFile(join(world.path, "new.txt"), "new file\n");
  await rm(join(world.path, "removed.txt"));
  return world;
}
