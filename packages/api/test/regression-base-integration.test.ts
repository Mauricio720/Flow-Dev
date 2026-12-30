import { dirname, join } from "node:path";
import { writeFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { createWorkBaseService } from "../src/infra/workBaseComposition";
import { WorkBaseService } from "../src/application/services/worktrees/workBaseService";
import type { BaseIntegrator } from "../src/application/worktrees/baseIntegrator";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git, githubOf, openSession, worktreeWorld, type WorktreeWorld } from "./worktree-support";

const PAGE = "apps/web/page.ts";
const BASE_PAGE = "export const fromBase = true;\n";
const LOCAL_PAGE = "export const local = true;\n";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function cycleOf(world: WorktreeWorld) {
  return new DrizzleReviewCycleDao(world.setup.database).create({
    taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: machineIdentity(), startedBy: world.setup.ownerId,
    requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" },
    executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/test", partial: false,
    basis: "tasks", criteriaId: null, kind: "regression", stepRole: "regression",
  });
}

async function advanceBase(world: WorktreeWorld) {
  const branch = git(githubOf(world.clone), ["symbolic-ref", "--short", "HEAD"]);
  const other = join(dirname(world.clone), "other");
  git(world.clone, ["push", "-q", githubOf(world.clone), branch]);
  git(dirname(world.clone), ["clone", "-q", "-b", branch, githubOf(world.clone), other]);
  git(other, ["config", "user.email", "flow@test.local"]);
  git(other, ["config", "user.name", "Flow Test"]);
  await writeFile(join(other, PAGE), BASE_PAGE);
  git(other, ["commit", "-qam", "base avança"]);
  git(other, ["push", "-q", "origin", branch]);
}

describe("integration before a regression round", () => {
  it("V-05a integrates a non-conflicting base before capturing the code tree", async () => {
    const world = await worktreeWorld();
    await openSession(world);
    await advanceBase(world);
    const cycle = await cycleOf(world);
    const result = await createWorkBaseService(world.setup.database).integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 1 });
    expect(result.kind).toBe("ready");
    expect(git(world.worktree, ["show", "HEAD:apps/web/page.ts"])).toBe(BASE_PAGE.trim());
    const record = await new DrizzleBaseIntegrationDao(world.setup.database).latest({ taskId: cycle.taskId, moment: "regression" });
    expect(record).toMatchObject({ result: "integrated", baseBranch: "master", round: 1, cycleId: cycle.id });
  });

  it("V-05b continues when the base cannot be fetched and records unavailable", async () => {
    const world = await worktreeWorld();
    await openSession(world);
    git(world.clone, ["remote", "set-url", "origin", "http://127.0.0.1:1/unavailable.git"]);
    const cycle = await cycleOf(world);
    const result = await createWorkBaseService(world.setup.database).integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 1 });
    expect(result.kind).toBe("ready");
    expect(await new DrizzleBaseIntegrationDao(world.setup.database).latest({ taskId: cycle.taskId, moment: "regression" })).toMatchObject({ result: "unavailable" });
  });
  it("V-05c integrates a base that advances during correction before round two", async () => {
    const world = await worktreeWorld();
    await openSession(world);
    const cycle = await cycleOf(world);
    const service = createWorkBaseService(world.setup.database);
    await service.integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 1 });
    await advanceBase(world);
    const result = await service.integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 2 });
    expect(result.kind).toBe("ready");
    expect(git(world.worktree, ["show", "HEAD:apps/web/page.ts"])).toBe(BASE_PAGE.trim());
    expect(await new DrizzleBaseIntegrationDao(world.setup.database).latest({ taskId: cycle.taskId, moment: "regression" })).toMatchObject({ result: "integrated", round: 2 });
  });
  it("V-05d integrates the advanced base before retrying the failed round", async () => {
    const world = await worktreeWorld();
    await openSession(world);
    await advanceBase(world);
    const cycle = await cycleOf(world);
    const result = await createWorkBaseService(world.setup.database).integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 1 });
    expect(result.kind).toBe("ready");
    expect(git(world.worktree, ["show", "HEAD:apps/web/page.ts"])).toBe(BASE_PAGE.trim());
    expect(await new DrizzleBaseIntegrationDao(world.setup.database).latest({ taskId: cycle.taskId, moment: "regression" })).toMatchObject({ result: "integrated", round: 1 });
  });

  it("V-09g only warns about a checkout conflict without changing the operator clone", async () => {
    const world = await worktreeWorld("checkout");
    await openSession(world);
    await writeFile(join(world.clone, PAGE), LOCAL_PAGE);
    const head = git(world.clone, ["rev-parse", "HEAD"]);
    const cycle = await cycleOf(world);
    const begin = vi.fn();
    const integrator = { check: async () => ({ kind: "conflict" as const, baseSha: "a".repeat(40), files: [PAGE] }), begin } as unknown as BaseIntegrator;
    const service = new WorkBaseService({ tasks: async () => ({ issueNumber: 41, repository: { owner: "acme", name: "private" }, checkoutRoot: world.clone, checkoutPath: world.clone, mode: "checkout" }), origins: { defaultBase: async () => "master", isValidBranchName: async () => true }, integrator, integrations: new DrizzleBaseIntegrationDao(world.setup.database), code: { current: async () => null } });
    const result = await service.integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 1 });
    expect(result.kind).toBe("ready");
    expect(begin).not.toHaveBeenCalled();
    expect(git(world.clone, ["rev-parse", "HEAD"])).toBe(head);
    expect(await new DrizzleBaseIntegrationDao(world.setup.database).latest({ taskId: cycle.taskId, moment: "regression" })).toMatchObject({ result: "conflict", files: [{ path: PAGE }] });
  });
});
