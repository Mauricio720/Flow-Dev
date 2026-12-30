import { dirname, join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { git, githubOf, openSession, worktreeWorld, type WorktreeWorld } from "./worktree-support";

export const CONFLICT_PATH = "apps/web/page.ts";
export const WORK_CONTENT = "export const value = 'work';\n";
export const BASE_CONTENT = "export const value = 'base';\n";
export const PENDING_PATH = "apps/web/pending.ts";

export async function regressionCycle(world: WorktreeWorld) {
  return new DrizzleReviewCycleDao(world.setup.database).create({
    taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: machineIdentity(), startedBy: world.setup.ownerId,
    requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" },
    executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/test", partial: false,
    basis: "tasks", criteriaId: null, kind: "regression", stepRole: "regression",
  });
}

export function publishBase(world: WorktreeWorld) {
  const branch = git(githubOf(world.clone), ["symbolic-ref", "--short", "HEAD"]);
  if (!git(githubOf(world.clone), ["branch", "--list", branch])) git(world.clone, ["push", "-q", githubOf(world.clone), branch]);
  return branch;
}

export function advanceBaseWith(world: WorktreeWorld, path: string, content: string) {
  return advanceBranchWith(world, { branch: publishBase(world), path, content });
}

export async function advanceBranchWith(world: WorktreeWorld, { branch, path, content }: { branch: string; path: string; content: string }) {
  const other = join(dirname(world.clone), `base-${crypto.randomUUID()}`);
  git(dirname(world.clone), ["clone", "-q", "-b", branch, githubOf(world.clone), other]);
  git(other, ["config", "user.email", "flow@test.local"]);
  git(other, ["config", "user.name", "Flow Test"]);
  await mkdir(dirname(join(other, path)), { recursive: true });
  await writeFile(join(other, path), content);
  git(other, ["add", "-f", path]);
  git(other, ["commit", "-qm", "base avança"]);
  git(other, ["push", "-q", "origin", branch]);
  return git(other, ["rev-parse", "HEAD"]);
}

export async function conflictingWorld() {
  const world = await worktreeWorld();
  await openSession(world);
  await writeFile(join(world.worktree, CONFLICT_PATH), WORK_CONTENT);
  await writeFile(join(world.worktree, PENDING_PATH), "export const pending = true;\n");
  const baseSha = await advanceBaseWith(world, CONFLICT_PATH, BASE_CONTENT);
  return { ...world, baseSha };
}
