import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GitCheckoutBranchPreparer } from "../src/infra/worktrees/gitCheckoutBranchPreparer";

const roots: string[] = [];
const preparer = new GitCheckoutBranchPreparer();
const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))); });

async function checkout() {
  const root = await mkdtemp(join(tmpdir(), "checkout-branch-"));
  roots.push(root);
  git(root, ["init", "-q", "-b", "main"]);
  git(root, ["config", "user.email", "test@example.com"]);
  git(root, ["config", "user.name", "Test"]);
  await writeFile(join(root, "tracked.txt"), "initial\n");
  git(root, ["add", "tracked.txt"]);
  git(root, ["commit", "-q", "-m", "init"]);
  return root;
}

describe("GitCheckoutBranchPreparer", () => {
  it("creates a branch from the current checkout and carries working changes", async () => {
    const path = await checkout();
    await writeFile(join(path, "tracked.txt"), "modified\n");
    await writeFile(join(path, "new.txt"), "new\n");
    expect(await preparer.inspect({ path, branch: "flow/issue-42" })).toEqual({ kind: "create", from: "main" });
    expect(await preparer.prepare({ path, branch: "flow/issue-42" })).toEqual({ kind: "ready", created: true });
    expect(git(path, ["branch", "--show-current"])).toBe("flow/issue-42");
    expect(git(path, ["config", "branch.flow/issue-42.flowbase"])).toBe("main");
    expect(await readFile(join(path, "tracked.txt"), "utf8")).toBe("modified\n");
    expect(await readFile(join(path, "new.txt"), "utf8")).toBe("new\n");
  });

  it("keeps an existing target branch untouched and refuses to switch to it", async () => {
    const path = await checkout();
    git(path, ["switch", "-q", "-c", "flow/issue-42"]);
    git(path, ["config", "branch.flow/issue-42.flowbase", "feature/x"]);
    git(path, ["switch", "-q", "main"]);
    expect(await preparer.inspect({ path, branch: "flow/issue-42" })).toEqual({ kind: "branch_exists" });
    expect(await preparer.prepare({ path, branch: "flow/issue-42" })).toEqual({ kind: "branch_exists" });
    expect(git(path, ["branch", "--show-current"])).toBe("main");
    expect(git(path, ["config", "branch.flow/issue-42.flowbase"])).toBe("feature/x");
  });

  it("reports when the branch is created but its origin cannot be recorded", async () => {
    const path = await checkout();
    await writeFile(join(path, ".git", "config.lock"), "locked");
    expect(await preparer.prepare({ path, branch: "flow/issue-42" })).toEqual({ kind: "origin_unrecorded" });
    expect(git(path, ["branch", "--show-current"])).toBe("flow/issue-42");
    expect(git(path, ["config", "--list"])).not.toContain("branch.flow/issue-42.flowbase");
  });

  it("does nothing when already on the target branch and creates from detached HEAD", async () => {
    const path = await checkout();
    git(path, ["switch", "-q", "-c", "flow/issue-42"]);
    expect(await preparer.inspect({ path, branch: "flow/issue-42" })).toEqual({ kind: "already_on_branch" });
    expect(await preparer.prepare({ path, branch: "flow/issue-42" })).toEqual({ kind: "ready", created: false });
    git(path, ["switch", "--detach", "-q"]);
    expect(await preparer.inspect({ path, branch: "flow/issue-43" })).toEqual({ kind: "create", from: null });
    expect(await preparer.prepare({ path, branch: "flow/issue-43" })).toEqual({ kind: "ready", created: true });
    expect(git(path, ["config", "--list"])).not.toContain("branch.flow/issue-43.flowbase");
  });
});
