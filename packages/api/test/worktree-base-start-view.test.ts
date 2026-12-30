import { afterEach, describe, expect, it } from "vitest";
import { taskBaseIntegrations } from "../src/infra/database/schema";
import { readWorktreeChoiceState } from "../src/infra/database/dao/worktrees/drizzleWorktreeChoiceDao";
import { closeTaskFixture } from "./task-api-support";
import { publishedTask } from "./planning-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git, openSession, worktreeWorld } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("worktree start records", () => {
  it("V-10f records the first worktree start once", async () => {
    const world = await worktreeWorld();
    const sourceBranch = git(world.clone, ["branch", "--show-current"]);
    const baseSha = git(world.clone, ["rev-parse", "HEAD"]);
    git(world.clone, ["push", "-q", "origin", sourceBranch]);
    await openSession(world);
    await openSession(world);
    const records = await world.setup.database.select().from(taskBaseIntegrations);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ taskId: world.setup.taskId, moment: "start", baseBranch: sourceBranch, baseSha, result: "integrated" });
    expect(records[0]!.finishedAt).toEqual(records[0]!.createdAt);
  });

  it("V-01h maps divergent and unavailable starts to their workspace warnings", async () => {
    const setup = await publishedTask();
    const base = { taskId: setup.taskId, cycleId: null, round: null, publicationId: null, moment: "start" as const, baseBranch: "main", baseSha: null, files: [], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null };
    await setup.database.insert(taskBaseIntegrations).values({ ...base, result: "kept_local", failure: "diverged", createdAt: new Date("2026-12-29T12:00:00Z") });
    expect((await readWorktreeChoiceState(setup.database, setup.taskId)).baseStart).toEqual({ kind: "diverged", baseBranch: "main" });
    await setup.database.insert(taskBaseIntegrations).values({ ...base, result: "unavailable", failure: "no_network", createdAt: new Date("2026-12-29T12:00:01Z") });
    expect((await readWorktreeChoiceState(setup.database, setup.taskId)).baseStart).toEqual({ kind: "unverified", baseBranch: "main" });
    await setup.database.insert(taskBaseIntegrations).values({ ...base, result: "current", failure: null, createdAt: new Date("2026-12-29T12:00:02Z") });
    expect((await readWorktreeChoiceState(setup.database, setup.taskId)).baseStart).toBeNull();
  });
});
