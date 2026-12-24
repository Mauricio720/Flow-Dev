import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { access, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { GitRemoteBranchReader } from "../src/infra/worktrees/gitRemoteBranchReader";
import { GitWorktreeTransferPreparer } from "../src/infra/worktrees/gitWorktreeTransferPreparer";
import { git, remoteRepository } from "./remote-repository-support";
const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => Promise.all(cleanups.splice(0).map((cleanup) => cleanup())));
describe("GitWorktreeTransferPreparer create", () => {

  it("V-04a creates a branch worktree from the fetched remote and copies missing env files", async () => {
    const world = await remoteRepository();
    cleanups.push(world.cleanup);
    const reader = new GitRemoteBranchReader();
    const lookup = await reader.lookup({ checkoutRoot: world.checkoutRoot, repository: "acme/shop", branch: "flow/issue-41" });
    if (lookup.kind !== "found") throw new Error("expected project remote");
    const fetched = await reader.fetch({ checkoutRoot: world.checkoutRoot, remote: lookup.remote, branch: "flow/issue-41" });
    if (fetched.kind !== "fetched") throw new Error("expected fetched branch");
    await writeFile(join(world.checkoutRoot, "README.md"), "uncommitted clone edit\n");
    const cloneHead = git(world.checkoutRoot, "rev-parse", "HEAD");
    const cloneBranch = git(world.checkoutRoot, "branch", "--show-current");
    await writeFile(join(world.checkoutRoot, ".env.local"), "TOKEN=local\n");
    const path = join(world.root, "worktrees", "issue-41");
    const prepared = await new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector()).prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch: "flow/issue-41" }, source: { kind: "remote", ref: fetched.ref } });
    expect(prepared).toEqual({ kind: "ready", path });
    expect(await readFile(join(path, "feature.txt"), "utf8")).toBe("remote branch\n");
    expect(git(path, "rev-parse", "--abbrev-ref", "@{u}")).toBe("upstream/flow/issue-41");
    expect(await readFile(join(path, ".env.local"), "utf8")).toBe("TOKEN=local\n");
    expect(git(world.checkoutRoot, "rev-parse", "HEAD")).toBe(cloneHead);
    expect(git(world.checkoutRoot, "branch", "--show-current")).toBe(cloneBranch);
    expect(await readFile(join(world.checkoutRoot, "README.md"), "utf8")).toBe("uncommitted clone edit\n");
  });

  it("V-04h creates an absent local branch from the checkout HEAD", async () => {
    const world = await remoteRepository();
    cleanups.push(world.cleanup);
    const path = join(world.root, "worktrees", "issue-999");
    const prepared = await new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector()).prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch: "flow/issue-999" }, source: { kind: "local_or_head" } });
    expect(prepared).toEqual({ kind: "ready", path });
    await access(join(path, "README.md"));
    expect(await readFile(join(path, "README.md"), "utf8")).toBe("base\n");
  });

  it("V-04h uses an existing local branch for local_or_head", async () => {
    const world = await remoteRepository();
    cleanups.push(world.cleanup);
    const branch = "flow/issue-888";
    await writeFile(join(world.checkoutRoot, "local.txt"), "local branch\n");
    execFileSync("git", ["switch", "-q", "-c", branch], { cwd: world.checkoutRoot });
    execFileSync("git", ["add", "local.txt"], { cwd: world.checkoutRoot });
    execFileSync("git", ["commit", "-q", "-m", "local"], { cwd: world.checkoutRoot });
    execFileSync("git", ["switch", "-q", "main"], { cwd: world.checkoutRoot });
    const path = join(world.root, "worktrees", "issue-888");
    const prepared = await new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector()).prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch }, source: { kind: "local_or_head" } });
    expect(prepared).toEqual({ kind: "ready", path });
    expect(await readFile(join(path, "local.txt"), "utf8")).toBe("local branch\n");
  });
});
