import { afterEach, describe, expect, it } from "vitest";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { divergentWorld, git, integratorFor, referenceFor, targetFor } from "./base-integrator-support";

const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

async function begun(beforeBegin?: (path: string) => unknown) {
  const world = await divergentWorld((path) => writeFile(join(path, "README.md"), "base\nsecond\n"));
  worlds.push(world);
  await writeFile(join(world.path, "README.md"), "work\nsecond\n");
  beforeBegin?.(world.path);
  const integrator = integratorFor(world);
  const result = await integrator.begin(targetFor(world));
  expect(result.kind).toBe("conflict");
  const files = result.kind === "conflict" ? result.files : [];
  return { world, complete: () => integrator.complete(referenceFor(world, files)) };
}

const resolve = (path: string) => writeFile(join(path, "README.md"), "resolved\nsecond\n");

describe("GitBaseIntegrator.complete", () => {
  it("rejects a resolution with conflict markers", async () => {
    const { complete } = await begun();
    expect(await complete()).toMatchObject({ kind: "invalid", reason: expect.stringContaining("README.md") });
  });

  it("rejects a session commit without moving the branch again", async () => {
    const { world, complete } = await begun();
    await resolve(world.path);
    git(world.path, "add", "README.md");
    git(world.path, "commit", "-q", "-m", "session commit");
    const head = git(world.path, "rev-parse", "HEAD");
    expect(await complete()).toMatchObject({ kind: "invalid" });
    expect(git(world.path, "rev-parse", "HEAD")).toBe(head);
  });

  it("reports additional files changed by the resolution", async () => {
    const { world, complete } = await begun();
    await resolve(world.path);
    await mkdir(join(world.path, "src"));
    await writeFile(join(world.path, "src/extra.ts"), "export {};\n");
    expect(await complete()).toEqual({ kind: "resolved", extraFiles: ["src/extra.ts"] });
  });

  it("rejects when the session switches branches", async () => {
    const { world, complete } = await begun();
    git(world.path, "switch", "-q", "-c", "other");
    expect(await complete()).toMatchObject({ kind: "invalid" });
  });

  it("moves a branch without own commits to the base and keeps the resolution pending", async () => {
    const { world, complete } = await begun();
    await resolve(world.path);
    expect(await complete()).toEqual({ kind: "resolved", extraFiles: [] });
    expect(git(world.path, "rev-parse", "HEAD")).toBe(world.baseSha);
    expect(git(world.path, "status", "--porcelain")).toContain("README.md");
    expect(await readFile(join(world.path, "README.md"), "utf8")).toBe("resolved\nsecond\n");
  });

  it("merges an own conflicting commit and keeps another pending file in the merge", async () => {
    const { world, complete } = await begun((path) => { git(path, "add", "README.md"); git(path, "commit", "-q", "-m", "own conflicting commit"); });
    const ownCommit = git(world.path, "rev-parse", "HEAD");
    await resolve(world.path);
    await writeFile(join(world.path, "pending.txt"), "pending\n");
    expect(await complete()).toEqual({ kind: "resolved", extraFiles: ["pending.txt"] });
    expect(git(world.path, "rev-parse", "HEAD^1")).toBe(ownCommit);
    expect(git(world.path, "rev-parse", "HEAD^2")).toBe(world.baseSha);
    expect(await readFile(join(world.path, "pending.txt"), "utf8")).toBe("pending\n");
    expect(git(world.path, "show", "HEAD:pending.txt")).toBe("pending");
  });
});
