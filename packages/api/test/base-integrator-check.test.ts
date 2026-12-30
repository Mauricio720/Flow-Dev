import { afterEach, describe, expect, it } from "vitest";
import { rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { GitBaseIntegrator } from "../src/infra/worktrees/gitBaseIntegrator";
import { baseSource, baseWorld, git } from "./base-integrator-support";
import { workSnapshot } from "../src/infra/worktrees/gitWorkSnapshot";

const worlds: Awaited<ReturnType<typeof baseWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

describe("GitBaseIntegrator.check", () => {
  it("reports a conflict in a Markdown file without changing the worktree", async () => {
    const world = await baseWorld();
    worlds.push(world);
    git(world.path, "branch", "base", world.head);
    git(world.path, "switch", "-q", "base");
    await writeFile(join(world.path, "README.md"), "base changed\n");
    git(world.path, "add", "README.md");
    git(world.path, "commit", "-q", "-m", "base change");
    const base = git(world.path, "rev-parse", "HEAD");
    git(world.path, "switch", "-q", "-c", "work", world.head);
    await writeFile(join(world.path, "README.md"), "work\n");
    git(world.path, "add", "README.md");
    git(world.path, "commit", "-q", "-m", "work");
    await writeFile(join(world.path, "README.md"), "pending work\n");
    const before = git(world.path, "status", "--porcelain");
    const integrator = new GitBaseIntegrator(baseSource(base));
    expect(await integrator.check(target(world))).toEqual({ kind: "conflict", baseSha: base, files: ["README.md"] });
    expect(git(world.path, "status", "--porcelain")).toBe(before);
  });

  it("reports current when the base is already an ancestor", async () => {
    const world = await baseWorld();
    worlds.push(world);
    const status = git(world.path, "status", "--porcelain");
    expect(await workSnapshot(world.path)).not.toBeNull();
    expect(await new GitBaseIntegrator(baseSource(world.head)).check(target(world))).toEqual({ kind: "current", baseSha: world.head });
    expect(git(world.path, "status", "--porcelain")).toBe(status);
    expect(git(world.path, "rev-parse", "HEAD")).toBe(world.head);
  });

  it("calculates a clean merge in less than two seconds", async () => {
    const world = await baseWorld();
    worlds.push(world);
    const base = await branchCommit(world, "base", async (path) => writeFile(join(path, "base.txt"), "base\n"));
    git(world.path, "switch", "-q", "--detach", world.head);
    git(world.path, "switch", "-q", "-c", "work");
    await writeFile(join(world.path, "work.txt"), "work\n");
    git(world.path, "add", "work.txt");
    git(world.path, "commit", "-q", "-m", "work");
    const startedAt = performance.now();
    expect((await new GitBaseIntegrator(baseSource(base)).check(target(world))).kind).toBe("mergeable");
    expect(performance.now() - startedAt).toBeLessThan(2_000);
    const appliedAt = performance.now();
    expect((await new GitBaseIntegrator(baseSource(base)).begin({ ...target(world), branch: "work", id: "integration-1" })).kind).toBe("integrated");
    expect(performance.now() - appliedAt).toBeLessThan(2_000);
  });

  it("returns conflicting paths exactly, with accents, spaces and digits", async () => {
    const world = await baseWorld();
    worlds.push(world);
    const files = ["123", "com espaço.md", "especificação.md"];
    const writeAll = (content: string) => (path: string) => Promise.all(files.map((file) => writeFile(join(path, file), content)));
    const baseSha = await branchCommit(world, "base", writeAll("base\n"));
    await branchCommit(world, "work", writeAll("work\n"));
    expect(await new GitBaseIntegrator(baseSource(baseSha)).check(target(world))).toEqual({ kind: "conflict", baseSha, files });
  });

  it.each([
    { label: "binary file", expected: ["README.md"], baseAction: async (path: string) => writeFile(join(path, "README.md"), Buffer.from([0, 1, 2])), workAction: async (path: string) => writeFile(join(path, "README.md"), Buffer.from([3, 4, 5])) },
    { label: "delete against modification", expected: ["README.md"], baseAction: async (path: string) => rm(join(path, "README.md")), workAction: async (path: string) => writeFile(join(path, "README.md"), "changed by work\n") },
    { label: "different renames", expected: ["README.md", "base.md", "work.md"], baseAction: async (path: string) => rename(join(path, "README.md"), join(path, "base.md")), workAction: async (path: string) => rename(join(path, "README.md"), join(path, "work.md")) },
  ])("lists the $label conflict", async ({ baseAction, workAction, expected }) => {
    const world = await baseWorld();
    worlds.push(world);
    const baseSha = await branchCommit(world, "base", baseAction);
    await branchCommit(world, "work", workAction);
    const result = await new GitBaseIntegrator(baseSource(baseSha)).check(target(world));
    expect(result).toMatchObject({ kind: "conflict", files: expected });
  });
});

function target(world: Awaited<ReturnType<typeof baseWorld>>) {
  return { checkoutRoot: world.root, path: world.path, branch: "main", repository: "acme/shop", baseBranch: "main" };
}

async function branchCommit({ path, head }: Awaited<ReturnType<typeof baseWorld>>, branch: string, change: (path: string) => Promise<unknown>) {
  git(path, "switch", "-q", "--detach", head);
  git(path, "switch", "-q", "-c", branch);
  await change(path);
  git(path, "add", "-A");
  git(path, "commit", "-q", "-m", branch);
  return git(path, "rev-parse", "HEAD");
}
