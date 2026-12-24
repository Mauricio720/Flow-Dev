import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git, githubOf, openSession, worktreeWorld, type WorktreeWorld } from "./worktree-support";

const PAGE = "apps/web/page.ts";
const BASE_PAGE = "export const fromBase = true;\n";
const LOCAL_PAGE = "export const local = true;\n";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function advanceBase(world: WorktreeWorld) {
  const base = git(world.clone, ["symbolic-ref", "--short", "HEAD"]);
  const other = join(dirname(world.clone), "other");
  git(world.clone, ["push", "-q", githubOf(world.clone), base]);
  git(dirname(world.clone), ["clone", "-q", "-b", base, githubOf(world.clone), other]);
  git(other, ["config", "user.email", "flow@test.local"]);
  git(other, ["config", "user.name", "Flow Test"]);
  await writeFile(join(other, PAGE), BASE_PAGE);
  git(other, ["commit", "-qam", "base avança"]);
  git(other, ["push", "-q", "origin", base]);
  return git(other, ["rev-parse", "HEAD"]);
}

async function behindWorld(mode: "worktree" | "checkout" = "worktree") {
  const world = await worktreeWorld(mode);
  await openSession(world);
  const baseHead = await advanceBase(world);
  const scope = { taskId: world.setup.taskId, projectId: world.setup.project.id };
  return { world, baseHead, scope, service: createWorkCodeService(world.setup.database) };
}

const headOf = (folder: string) => git(folder, ["rev-parse", "HEAD"]);

describe("base branch update before a Regression round", () => {
  it("fast-forwards the worktree, keeps the pending work and returns the updated fingerprint", async () => {
    const { world, baseHead, scope, service } = await behindWorld();
    await mkdir(join(world.worktree, "src"), { recursive: true });
    await writeFile(join(world.worktree, "src/new.ts"), LOCAL_PAGE);
    const before = await service.current(scope);
    const updated = await service.updatedFromBase(scope);
    expect(headOf(world.worktree)).toBe(baseHead);
    expect(await readFile(join(world.worktree, PAGE), "utf8")).toBe(BASE_PAGE);
    expect(await readFile(join(world.worktree, "src/new.ts"), "utf8")).toBe(LOCAL_PAGE);
    expect(updated).not.toBe(before);
    expect(await service.current(scope)).toBe(updated);
  });

  it("leaves everything as it was when the pending work touches a file the base changed", async () => {
    const { world, scope, service } = await behindWorld();
    await writeFile(join(world.worktree, PAGE), LOCAL_PAGE);
    const head = headOf(world.worktree);
    const before = await service.current(scope);
    expect(await service.updatedFromBase(scope)).toBe(before);
    expect(headOf(world.worktree)).toBe(head);
    expect(await readFile(join(world.worktree, PAGE), "utf8")).toBe(LOCAL_PAGE);
  });

  it("does not merge a branch that already has its own commits", async () => {
    const { world, scope, service } = await behindWorld();
    await writeFile(join(world.worktree, "own.ts"), LOCAL_PAGE);
    git(world.worktree, ["add", "own.ts"]);
    git(world.worktree, ["commit", "-qm", "trabalho"]);
    const head = headOf(world.worktree);
    await service.updatedFromBase(scope);
    expect(headOf(world.worktree)).toBe(head);
  });

  it("never moves the operator's own clone in checkout mode", async () => {
    const { world, scope, service } = await behindWorld("checkout");
    const head = headOf(world.clone);
    await service.updatedFromBase(scope);
    expect(headOf(world.clone)).toBe(head);
  });
});
