import { afterEach, describe, expect, it } from "vitest";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { taskBaseIntegrations } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { ISSUE_BRANCH, git, openSession, worktreeWorld } from "./worktree-support";
import { publishBase, publishIssueBranch } from "./worktree-base-start-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("worktree start point", () => {
  it("V-01a starts from a remote base three commits ahead without moving the local branch", async () => {
    const world = await worktreeWorld();
    const sourceBranch = git(world.clone, ["branch", "--show-current"]);
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    const published = await publishBase(world.clone, sourceBranch, 3);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(published);
    expect(git(world.clone, ["rev-parse", sourceBranch])).toBe(local);
    expect(git(world.worktree, ["branch", "--show-current"])).toBe(ISSUE_BRANCH);
  });

  it("V-01a compares with the branch of the clone when it is not the default one", async () => {
    const world = await worktreeWorld();
    const defaultBranch = git(world.clone, ["branch", "--show-current"]);
    git(world.clone, ["push", "-q", "origin", defaultBranch]);
    git(world.clone, ["fetch", "-q", "origin"]);
    git(world.clone, ["symbolic-ref", "refs/remotes/origin/HEAD", `refs/remotes/origin/${defaultBranch}`]);
    git(world.clone, ["switch", "-q", "-c", "development"]);
    const published = await publishBase(world.clone, "development", 1);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(published);
    expect(git(world.clone, ["config", `branch.${ISSUE_BRANCH}.flowbase`])).toBe("development");
    expect(await world.setup.database.select().from(taskBaseIntegrations)).toMatchObject([{ moment: "start", baseBranch: "development", baseSha: published, result: "integrated" }]);
  });

  it("V-01b starts from an equal remote base", async () => {
    const world = await worktreeWorld();
    const sourceBranch = git(world.clone, ["branch", "--show-current"]);
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    git(world.clone, ["push", "-q", "origin", sourceBranch]);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(local);
  });

  it("V-01c keeps an unpushed local commit when it is ahead", async () => {
    const world = await worktreeWorld();
    const sourceBranch = git(world.clone, ["branch", "--show-current"]);
    await publishBase(world.clone, sourceBranch, 0);
    await writeFile(join(world.clone, "local.txt"), "local commit\n");
    git(world.clone, ["add", "local.txt"]);
    git(world.clone, ["commit", "-q", "-m", "local ahead"]);
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(local);
  });

  it("V-01d keeps a local commit when the local and remote bases diverged", async () => {
    const world = await worktreeWorld();
    const sourceBranch = git(world.clone, ["branch", "--show-current"]);
    await publishBase(world.clone, sourceBranch, 1);
    await writeFile(join(world.clone, "local.txt"), "local commit\n");
    git(world.clone, ["add", "local.txt"]);
    git(world.clone, ["commit", "-q", "-m", "local divergence"]);
    const local = git(world.clone, ["rev-parse", "HEAD"]);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(local);
    expect(git(world.clone, ["rev-parse", sourceBranch])).toBe(local);
  });

  it("V-01g uses an existing issue branch before the newer base", async () => {
    const world = await worktreeWorld();
    const sourceBranch = git(world.clone, ["branch", "--show-current"]);
    const issueSha = await publishIssueBranch(world.clone);
    await publishBase(world.clone, sourceBranch, 2);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(issueSha);
  });
});
