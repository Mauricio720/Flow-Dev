import { afterEach, describe, expect, it } from "vitest";
import { taskBaseIntegrations } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { PROJECT_REMOTE, cleanupTerminalFolders, openInput } from "./terminal-support";
import { git, openSession, worktreeWorld } from "./worktree-support";
import { publishBase } from "./worktree-base-start-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("worktree start point fallback", () => {
  it("V-01e starts from the local commit when the remote base is missing", async () => {
    const world = await worktreeWorld();
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(local);
  });

  it("V-01f opens from the local commit when the base cannot be checked", async () => {
    const world = await worktreeWorld();
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    const remoteUrl = git(world.clone, ["config", "--get", "remote.origin.url"]);
    const rewrite = git(world.clone, ["config", "--get-regexp", "^url"]).split("\n").map((line) => line.split(" ").slice(1)).find(([, value]) => value === PROJECT_REMOTE)?.[0];
    if (rewrite) git(world.clone, ["config", "--unset", "url." + rewrite + ".insteadOf"]);
    git(world.clone, ["config", "url.http://127.0.0.1:1/.insteadOf", remoteUrl]);
    await world.harness.caller.terminal.open(openInput(world.setup, { acceptHeadBase: true }) as never);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(local);
  });

  it("V-01e starts from the local commit of a branch that is not on GitHub, not from the default one", async () => {
    const world = await worktreeWorld();
    const defaultBranch = git(world.clone, ["branch", "--show-current"]);
    await publishBase(world.clone, defaultBranch, 2);
    git(world.clone, ["fetch", "-q", "origin"]);
    git(world.clone, ["symbolic-ref", "refs/remotes/origin/HEAD", `refs/remotes/origin/${defaultBranch}`]);
    git(world.clone, ["switch", "-q", "-c", "only-local"]);
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(local);
    expect(await world.setup.database.select().from(taskBaseIntegrations)).toMatchObject([{ baseBranch: "only-local", baseSha: null, result: "kept_local", failure: "missing" }]);
  });
});
