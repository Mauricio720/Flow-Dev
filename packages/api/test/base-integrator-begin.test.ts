import { afterEach, describe, expect, it, vi } from "vitest";
import { chmod, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { divergentWorld, folderState, git, ignoreLocally, integratorFor, targetFor, withoutGitIdentity, writeInto } from "./base-integrator-support";

const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { vi.unstubAllEnvs(); await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

async function lockedWorld(withConflict: boolean) {
  const world = await divergentWorld(async (path) => { await writeFile(join(path, "README.md"), "base\nsecond\n"); await writeInto(path, "locked/file.txt", "base\n"); });
  worlds.push(world);
  if (withConflict) await writeFile(join(world.path, "README.md"), "pending work\nsecond\n");
  await writeInto(world.path, "locked/keep.txt", "keep\n");
  await writeFile(join(world.path, "pending.txt"), "pending\n");
  return world;
}

async function beginWithLockedFolder(world: Awaited<ReturnType<typeof divergentWorld>>) {
  await chmod(join(world.path, "locked"), 0o500);
  try { return await integratorFor(world).begin(targetFor(world)); } finally { await chmod(join(world.path, "locked"), 0o700); }
}

describe("GitBaseIntegrator.begin", () => {
  it("integrates a new base file and leaves pending additions uncommitted", async () => {
    const world = await divergentWorld((path) => writeFile(join(path, "base.txt"), "base\n"));
    worlds.push(world);
    await writeFile(join(world.path, "pending.txt"), "pending\n");
    await writeFile(join(world.path, "shared.txt"), "local change\n");
    expect(await integratorFor(world).begin(targetFor(world))).toEqual({ kind: "integrated", baseSha: world.baseSha, backupRef: expect.stringMatching(/^refs\/flow-dev\/integracao\/.+\/antes$/), mergedTree: expect.stringMatching(/^[0-9a-f]{40}$/) });
    expect(await readFile(join(world.path, "base.txt"), "utf8")).toBe("base\n");
    expect(git(world.path, "status", "--porcelain")).toContain("?? pending.txt");
    expect(await readFile(join(world.path, "shared.txt"), "utf8")).toBe("local change\n");
    expect(git(world.path, "rev-parse", "HEAD")).toBe(world.baseSha);
  });

  it.each([{ label: "without a conflict", withConflict: false }, { label: "with a conflict", withConflict: true }])("undoes a write that fails halfway $label", async ({ withConflict }) => {
    const world = await lockedWorld(withConflict);
    const before = await folderState(world.path);
    const result = await beginWithLockedFolder(world);
    expect(result).toMatchObject({ kind: "refused", reason: expect.stringMatching(/^Não foi possível aplicar/) });
    expect(result).not.toMatchObject({ reason: expect.stringContaining("não pôde ser restaurada") });
    expect(await folderState(world.path)).toEqual(before);
  });

  it("says that the folder was not restored when undoing also fails", async () => {
    const world = await lockedWorld(false);
    await writeFile(join(world.path, ".git", "index.lock"), "");
    expect(await integratorFor(world).begin(targetFor(world))).toMatchObject({ kind: "refused", reason: expect.stringContaining("A pasta do trabalho não pôde ser restaurada") });
  });

  it("refuses an ignored collision that comes after thousands of files within the limit", async () => {
    const world = await divergentWorld(async (path) => { await Promise.all(Array.from({ length: 3_000 }, (_, index) => writeInto(path, `many/${index % 30}/${index}.txt`, `${index}\n`))); await writeFile(join(path, "zz.env"), "base\n"); });
    worlds.push(world);
    await ignoreLocally(world, "zz.env\n");
    await writeFile(join(world.path, "zz.env"), "local\n");
    const startedAt = performance.now();
    expect(await integratorFor(world).begin(targetFor(world))).toEqual({ kind: "refused", reason: "A base sobrescreveria o arquivo ignorado zz.env." });
    expect(performance.now() - startedAt).toBeLessThan(2_000);
  });

  it.each([{ identity: "configured", author: "Flow Test <flow@test.invalid>" }, { identity: "missing", author: "Flow Dev <flow-dev@localhost>" }])("signs the merge commit with the $identity identity", async ({ identity, author }) => {
    const world = await divergentWorld((path) => writeFile(join(path, "base.txt"), "base\n"), (path) => writeFile(join(path, "own.txt"), "own\n"));
    worlds.push(world);
    if (identity === "missing") withoutGitIdentity(world.path);
    expect((await integratorFor(world).begin(targetFor(world))).kind).toBe("integrated");
    expect(git(world.path, "log", "-1", "--format=%an <%ae>|%cn <%ce>")).toBe(`${author}|${author}`);
  });
});
