import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GitBranchOrigin } from "../src/infra/worktrees/gitBranchOrigin";

const roots: string[] = [];
const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const originReader = new GitBranchOrigin();

afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))); });

async function repository() {
  const root = await mkdtemp(join(tmpdir(), "branch-origin-"));
  roots.push(root);
  const checkout = join(root, "checkout");
  const bare = join(root, "origin.git");
  await mkdir(checkout);
  git(root, ["init", "--bare", "-q", bare]);
  git(checkout, ["init", "-q", "-b", "development"]);
  git(checkout, ["config", "user.email", "test@example.com"]);
  git(checkout, ["config", "user.name", "Test"]);
  await writeFile(join(checkout, "README.md"), "init\n");
  git(checkout, ["add", "README.md"]);
  git(checkout, ["commit", "-q", "-m", "init"]);
  git(checkout, ["remote", "add", "origin", bare]);
  git(checkout, ["push", "-q", "-u", "origin", "development"]);
  git(bare, ["symbolic-ref", "HEAD", "refs/heads/development"]);
  git(checkout, ["remote", "set-head", "origin", "development"]);
  return checkout;
}

describe("GitBranchOrigin", () => {
  it("uses a branch flowbase and falls back to origin HEAD", async () => {
    const checkoutRoot = await repository();
    expect(await originReader.defaultBase({ checkoutRoot, branch: "flow/issue-42" })).toBe("development");
    git(checkoutRoot, ["config", "branch.flow/issue-42.flowbase", "release"]);
    expect(await originReader.defaultBase({ checkoutRoot, branch: "flow/issue-42" })).toBe("release");
    expect(await originReader.defaultBase({ checkoutRoot, branch: "missing" })).toBe("development");
  });

  it("validates branch names with git check-ref-format", async () => {
    const checkoutRoot = await repository();
    for (const name of ["feature..x", "-x", "a b"]) expect(await originReader.isValidBranchName({ checkoutRoot, name })).toBe(false);
    for (const name of ["development", "feature/x"]) expect(await originReader.isValidBranchName({ checkoutRoot, name })).toBe(true);
  });
});
