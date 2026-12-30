import { afterEach, describe, expect, it } from "vitest";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { divergentWorld, git, integratorFor, targetFor } from "./base-integrator-support";

const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

async function world(baseChange: (path: string) => Promise<unknown>, workChange?: (path: string) => Promise<unknown>) {
  const created = await divergentWorld(baseChange, workChange);
  worlds.push(created);
  return created;
}

const baseFile = (path: string) => writeFile(join(path, "base.txt"), "base\n");
const begin = (target: Awaited<ReturnType<typeof world>>) => integratorFor(target).begin(targetFor(target));

describe("GitBaseIntegrator.begin with pending work", () => {
  it("keeps non-overlapping pending changes in the same file", async () => {
    const created = await world((path) => writeFile(join(path, "README.md"), "base changed\nsecond\n"));
    await writeFile(join(created.path, "README.md"), "base changed\nsecond\npending\n");
    expect((await begin(created)).kind).toBe("integrated");
    expect(await readFile(join(created.path, "README.md"), "utf8")).toBe("base changed\nsecond\npending\n");
    expect(git(created.path, "status", "--porcelain")).toContain("README.md");
  });

  it("preserves an own commit and leaves a pending change out of the merge commit", async () => {
    const created = await world(baseFile, (path) => writeFile(join(path, "own.txt"), "own\n"));
    const ownCommit = git(created.path, "rev-parse", "HEAD");
    await writeFile(join(created.path, "pending.txt"), "pending\n");
    expect((await begin(created)).kind).toBe("integrated");
    expect(git(created.path, "rev-parse", "HEAD^1")).toBe(ownCommit);
    expect(git(created.path, "rev-parse", "HEAD^2")).toBe(created.baseSha);
    expect(git(created.path, "status", "--porcelain")).toContain("?? pending.txt");
  });

  it("keeps a commit already sent to the remote as an ancestor", async () => {
    const created = await world(baseFile, (path) => writeFile(join(path, "own.txt"), "own\n"));
    const ownCommit = git(created.path, "rev-parse", "HEAD");
    const bare = join(created.root, "remote.git");
    git(created.root, "init", "--bare", "-q", bare);
    git(created.path, "push", "-q", bare, "work:refs/heads/work");
    expect((await begin(created)).kind).toBe("integrated");
    expect(git(created.path, "merge-base", "--is-ancestor", ownCommit, "HEAD")).toBe("");
  });

  it("turns staged changes into ordinary pending changes", async () => {
    const created = await world(baseFile);
    await writeFile(join(created.path, "staged.txt"), "staged\n");
    git(created.path, "add", "staged.txt");
    expect((await begin(created)).kind).toBe("integrated");
    expect(git(created.path, "status", "--porcelain")).toContain("?? staged.txt");
    expect(await readFile(join(created.path, "staged.txt"), "utf8")).toBe("staged\n");
  });
});
