import { afterEach, describe, expect, it, vi } from "vitest";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { divergentWorld, git, integratorFor, referenceFor, targetFor, withoutGitIdentity } from "./base-integrator-support";

const ADDED = "notas de versão.md";
const ACCENTED = "especificação.md";
const RESOLVED = "resolved\n=======\nsecond\n";
const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { vi.unstubAllEnvs(); await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

async function conflicted(files: string[], workChange?: (path: string) => Promise<unknown>) {
  const world = await divergentWorld((path) => Promise.all(files.map((file) => writeFile(join(path, file), "base\nsecond\n"))), workChange);
  worlds.push(world);
  await Promise.all(files.map((file) => writeFile(join(world.path, file), "work\nsecond\n")));
  const integrator = integratorFor(world);
  const begin = await integrator.begin(targetFor(world));
  const listed = begin.kind === "conflict" ? begin.files : [];
  return { world, integrator, listed, complete: () => integrator.complete(referenceFor(world, listed)) };
}

const resolve = (path: string, files: string[]) => Promise.all(files.map((file) => writeFile(join(path, file), RESOLVED)));

describe("GitBaseIntegrator.complete markers", () => {
  it.each([{ label: "an accented path", file: ACCENTED }, { label: "a numeric name", file: "123" }, { label: "a name with spaces", file: ADDED }])("rejects markers left in $label", async ({ file }) => {
    const { world, listed, complete } = await conflicted([file, "README.md"]);
    expect(listed).toEqual(["README.md", file].sort());
    await resolve(world.path, ["README.md"]);
    expect(await complete()).toEqual({ kind: "invalid", reason: `O arquivo ${file} ainda contém marcas de conflito.` });
    await resolve(world.path, [file]);
    expect(await complete()).toEqual({ kind: "resolved", extraFiles: [] });
  });

  it("rejects markers left in a file that stopped being tracked", async () => {
    const { world, complete } = await conflicted([ADDED]);
    git(world.path, "reset", "-q");
    expect(git(world.path, "status", "--porcelain")).toContain("??");
    expect(await complete()).toMatchObject({ kind: "invalid", reason: expect.stringContaining(ADDED) });
  });

  it("accepts a conflicted file removed by the resolution", async () => {
    const { world, complete } = await conflicted([ADDED]);
    await rm(join(world.path, ADDED));
    expect(await complete()).toEqual({ kind: "resolved", extraFiles: [] });
  });
});

describe("GitBaseIntegrator.complete merge commit", () => {
  it("keeps pending work out of the merge when the own commit does not conflict", async () => {
    const own = async (path: string) => writeFile(join(path, "own.txt"), "own\n");
    const world = await divergentWorld((path) => writeFile(join(path, "README.md"), "base\nsecond\n"), own);
    worlds.push(world);
    const ownCommit = git(world.path, "rev-parse", "HEAD");
    await writeFile(join(world.path, "README.md"), "work\nsecond\n");
    await writeFile(join(world.path, "pending.txt"), "pending\n");
    const integrator = integratorFor(world);
    expect((await integrator.begin(targetFor(world))).kind).toBe("conflict");
    await resolve(world.path, ["README.md"]);
    expect(await integrator.complete(referenceFor(world, ["README.md"]))).toEqual({ kind: "resolved", extraFiles: [] });
    expect([git(world.path, "rev-parse", "HEAD^1"), git(world.path, "rev-parse", "HEAD^2")]).toEqual([ownCommit, world.baseSha]);
    expect(git(world.path, "show", "HEAD:README.md")).toBe("base\nsecond");
    expect(git(world.path, "status", "--porcelain")).toBe("M README.md\n?? pending.txt");
    expect(await readFile(join(world.path, "README.md"), "utf8")).toBe(RESOLVED);
  });

  it.each([{ identity: "configured", author: "Flow Test" }, { identity: "missing", author: "Flow Dev" }])("signs the resolved merge with the $identity identity", async ({ identity, author }) => {
    const { world, complete } = await conflicted(["README.md"], (path) => writeFile(join(path, "README.md"), "committed\nsecond\n"));
    await resolve(world.path, ["README.md"]);
    if (identity === "missing") withoutGitIdentity(world.path);
    expect((await complete()).kind).toBe("resolved");
    expect(git(world.path, "log", "-1", "--format=%an|%cn")).toBe(`${author}|${author}`);
  });
});
