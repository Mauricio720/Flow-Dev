import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { cleanRoots, cleanWorld, git, manager } from "./worktree-removal-support";

afterEach(cleanRoots);

describe("GitWorktreeManager removal", () => {
  it("removes a clean, pushed worktree and its local branch", async () => {
    const world = await cleanWorld();
    expect(await manager.removal(world.target)).toEqual({ kind: "removable" });
    expect(await manager.remove(world.target)).toEqual({ kind: "removed", branchDeleted: true });
    expect(git(world.checkoutRoot, ["branch", "--list", "flow/issue-42"])).toBe("");
    await expect(mkdir(world.path)).resolves.toBeUndefined();
  });

  it("blocks dirty worktrees and local commits not pushed to origin", async () => {
    const dirty = await cleanWorld();
    await writeFile(join(dirty.path, "README.md"), "changed\n");
    expect(await manager.removal(dirty.target)).toEqual({ kind: "blocked", reason: "dirty" });
    expect(await manager.remove(dirty.target)).toMatchObject({ kind: "refused" });
    const ahead = await cleanWorld();
    await writeFile(join(ahead.path, "ahead.txt"), "ahead\n");
    git(ahead.path, ["add", "ahead.txt"]);
    git(ahead.path, ["commit", "-q", "-m", "ahead"]);
    expect(await manager.removal(ahead.target)).toEqual({ kind: "blocked", reason: "unpushed" });
  });

  it("blocks missing upstreams, including a remote branch deleted after push", async () => {
    const missing = await cleanWorld();
    git(missing.path, ["branch", "--unset-upstream"]);
    expect(await manager.removal(missing.target)).toEqual({ kind: "blocked", reason: "no_upstream" });
    const deleted = await cleanWorld();
    git(deleted.checkoutRoot, ["push", "-q", "origin", "--delete", "flow/issue-42"]);
    expect(await manager.removal(deleted.target)).toEqual({ kind: "blocked", reason: "no_upstream" });
  });

  it("distinguishes an inaccessible origin from a missing branch", async () => {
    const world = await cleanWorld();
    git(world.checkoutRoot, ["remote", "set-url", "origin", join(world.checkoutRoot, "missing-origin")]);
    expect(await manager.removal(world.target)).toEqual({ kind: "blocked", reason: "origin_unavailable" });
  });

  it("keeps the branch when git refuses to delete it after removing the folder", async () => {
    const world = await cleanWorld();
    const lock = git(world.checkoutRoot, ["rev-parse", "--git-path", "refs/heads/flow/issue-42.lock"]);
    const lockPath = lock.startsWith("/") ? lock : join(world.checkoutRoot, lock);
    await mkdir(dirname(lockPath), { recursive: true });
    await writeFile(lockPath, "locked");
    const result = await manager.remove(world.target);
    expect(result).toMatchObject({ kind: "removed", branchDeleted: false });
    if (result.kind === "removed" && !result.branchDeleted) expect(result.gitReason).toContain("lock");
    expect(git(world.checkoutRoot, ["branch", "--list", "flow/issue-42"])).not.toBe("");
  });
});
