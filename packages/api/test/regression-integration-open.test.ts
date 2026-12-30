import { dirname, join } from "node:path";
import { writeFile, mkdir } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { createWorkBaseService } from "../src/infra/workBaseComposition";
import { openRegressionStep } from "../src/application/services/review/regressionStepOpen";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git, githubOf, openSession, worktreeWorld } from "./worktree-support";

const FIRST = "apps/web/one.ts";
const SECOND = "apps/web/two.ts";
const LOCAL = "export const value = 'work';\n";
const BASE = "export const value = 'base';\n";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression conflict resolution open", () => {
  it("opens the executor in integrate with the conflicting paths", async () => {
    const world = await worktreeWorld();
    await openSession(world);
    for (const path of [FIRST, SECOND]) {
      await mkdir(dirname(join(world.worktree, path)), { recursive: true });
      await writeFile(join(world.worktree, path), LOCAL);
    }
    const basePath = join(dirname(world.clone), "base-change");
    git(world.clone, ["push", "-q", githubOf(world.clone), git(world.clone, ["symbolic-ref", "--short", "HEAD"])]);
    git(dirname(world.clone), ["clone", "-q", "-b", git(world.clone, ["symbolic-ref", "--short", "HEAD"]), githubOf(world.clone), basePath]);
    git(basePath, ["config", "user.email", "flow@test.local"]);
    git(basePath, ["config", "user.name", "Flow Test"]);
    for (const path of [FIRST, SECOND]) {
      await mkdir(dirname(join(basePath, path)), { recursive: true });
      await writeFile(join(basePath, path), BASE);
    }
    git(basePath, ["add", FIRST, SECOND]);
    git(basePath, ["commit", "-qm", "base conflicts"]);
    git(basePath, ["push", "-q", "origin", "HEAD"]);
    const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({
      taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: machineIdentity(), startedBy: world.setup.ownerId,
      requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" },
      executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/test", partial: false,
      basis: "tasks", criteriaId: null, kind: "regression", stepRole: "regression",
    });
    let opened: { role: string; prompt?: string } | null = null;
    const result = await openRegressionStep({
      cycle,
      cycles: { transition: async ({ next }) => ({ ...cycle, ...next, revision: cycle.revision + 1 }), sessionTurn: async () => null, openRound: async () => undefined },
      messenger: { send: async () => undefined },
      code: { current: async () => null },
      base: createWorkBaseService(world.setup.database),
      open: { open: async ({ role, prompt }) => { opened = { role, prompt }; return "session"; } },
      now: () => new Date("2026-12-29T12:00:00Z"),
    });
    expect(result).toBe("session");
    expect(opened).toMatchObject({ role: "integrate" });
    expect(opened?.prompt).toContain(FIRST);
    expect(opened?.prompt).toContain(SECOND);
  });
});
