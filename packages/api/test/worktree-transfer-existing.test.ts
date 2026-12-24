import { afterEach, describe, expect, it } from "vitest";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { GitRemoteBranchReader } from "../src/infra/worktrees/gitRemoteBranchReader";
import { GitWorktreeTransferPreparer } from "../src/infra/worktrees/gitWorktreeTransferPreparer";
import { git, remoteRepository } from "./remote-repository-support";
const cleanups: Array<() => Promise<void>> = [];
const branch = "flow/issue-41";
afterEach(async () => Promise.all(cleanups.splice(0).map((cleanup) => cleanup())));
async function setup() {
  const world = await remoteRepository();
  cleanups.push(world.cleanup);
  const lookup = await new GitRemoteBranchReader().lookup({ checkoutRoot: world.checkoutRoot, repository: "acme/shop", branch });
  if (lookup.kind !== "found") throw new Error("expected project remote");
  const fetched = await new GitRemoteBranchReader().fetch({ checkoutRoot: world.checkoutRoot, remote: lookup.remote, branch });
  if (fetched.kind !== "fetched") throw new Error("expected fetched branch");
  return { ...world, ref: fetched.ref, preparer: new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector()) };
}
function worktree(root: string, path: string, from: string) {
  git(root, "branch", branch, from);
  git(root, "worktree", "add", "-q", path, branch);
}
describe("GitWorktreeTransferPreparer existing branch", () => {
  it("V-04b fast-forwards a clean existing worktree and updates a local branch before creating its worktree", async () => {
    const world = await setup();
    const path = join(world.root, "worktrees", "issue-41");
    worktree(world.checkoutRoot, path, "main");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "ready", path });
    expect(git(path, "rev-parse", "HEAD")).toBe(git(world.checkoutRoot, "rev-parse", world.ref));
    const missingPath = join(world.root, "worktrees", "issue-41-new");
    const otherBranch = "flow/issue-42";
    git(world.checkoutRoot, "branch", otherBranch, "main");
    const moved = await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path: missingPath, branch: otherBranch }, source: { kind: "remote", ref: world.ref } });
    expect(moved).toEqual({ kind: "ready", path: missingPath });
    expect(git(world.checkoutRoot, "rev-parse", `refs/heads/${otherBranch}`)).toBe(git(world.checkoutRoot, "rev-parse", world.ref));
  });
  it("V-04c keeps an equal dirty branch and its uncommitted file intact", async () => {
    const world = await setup();
    const path = join(world.root, "worktrees", "issue-41");
    worktree(world.checkoutRoot, path, world.ref);
    await writeFile(join(path, "README.md"), "uncommitted\n");
    const head = git(path, "rev-parse", "HEAD");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "ready", path });
    expect(git(path, "rev-parse", "HEAD")).toBe(head);
    expect(await readFile(join(path, "README.md"), "utf8")).toBe("uncommitted\n");
  });
  it("V-04c keeps a branch ahead of the remote and its uncommitted file intact", async () => {
    const world = await setup();
    const path = join(world.root, "worktrees", "issue-41");
    git(world.checkoutRoot, "branch", branch, world.ref);
    git(world.checkoutRoot, "switch", "-q", branch);
    await writeFile(join(world.checkoutRoot, "ahead.txt"), "local commit\n");
    git(world.checkoutRoot, "add", "ahead.txt");
    git(world.checkoutRoot, "commit", "-q", "-m", "ahead");
    git(world.checkoutRoot, "switch", "-q", "main");
    git(world.checkoutRoot, "worktree", "add", "-q", path, branch);
    await writeFile(join(path, "README.md"), "uncommitted\n");
    const head = git(path, "rev-parse", "HEAD");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "ready", path });
    expect(git(path, "rev-parse", "HEAD")).toBe(head);
    expect(await readFile(join(path, "README.md"), "utf8")).toBe("uncommitted\n");
  });
  it("V-04d refuses a dirty worktree behind the remote without changing its branch or files", async () => {
    const world = await setup();
    const path = join(world.root, "worktrees", "issue-41");
    worktree(world.checkoutRoot, path, "main");
    await writeFile(join(path, "README.md"), "local edits\n");
    const head = git(path, "rev-parse", "HEAD");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "behind_dirty", path });
    expect(git(path, "rev-parse", "HEAD")).toBe(head);
    expect(await readFile(join(path, "README.md"), "utf8")).toBe("local edits\n");
  });
  it("V-04e refuses divergence while leaving the branch and files unchanged", async () => {
    const world = await setup();
    const path = join(world.root, "worktrees", "issue-41");
    git(world.checkoutRoot, "branch", branch, "main");
    git(world.checkoutRoot, "switch", "-q", branch);
    await writeFile(join(world.checkoutRoot, "local.txt"), "local commit\n");
    git(world.checkoutRoot, "add", "local.txt");
    git(world.checkoutRoot, "commit", "-q", "-m", "local divergence");
    git(world.checkoutRoot, "switch", "-q", "main");
    git(world.checkoutRoot, "worktree", "add", "-q", path, branch);
    const head = git(path, "rev-parse", "HEAD");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "diverged", path });
    expect(git(path, "rev-parse", "HEAD")).toBe(head);
    expect(await readFile(join(path, "local.txt"), "utf8")).toBe("local commit\n");
  });
  it("V-04f reports occupied folders and branches in use with their paths", async () => {
    const world = await setup();
    const occupied = join(world.root, "occupied");
    await mkdir(occupied);
    await writeFile(join(occupied, "note.txt"), "keep\n");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path: occupied, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "folder_conflict", path: occupied });
    const busy = join(world.root, "busy");
    worktree(world.checkoutRoot, busy, "main");
    const elsewhere = join(world.root, "elsewhere");
    expect(await world.preparer.prepare({ target: { checkoutRoot: world.checkoutRoot, path: elsewhere, branch }, source: { kind: "remote", ref: world.ref } })).toEqual({ kind: "branch_busy", path: busy });
  });
});
