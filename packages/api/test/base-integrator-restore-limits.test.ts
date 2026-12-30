import { afterEach, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { bringing, expectKept, linkTo, SWAPPED_FOLDERS, WORK_SHAPES } from "./base-integrator-link-support";
import { divergentWorld, folderState, git, ignoreLocally, integratorFor, referenceFor, restorableWorld, targetFor, writeInto } from "./base-integrator-support";

const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });
async function conflictWorld() {
  const world = await restorableWorld();
  worlds.push(world);
  return world;
}

describe("GitBaseIntegrator restoration limits", () => {
  it.each([{ kind: "conflict", pending: "work\nsecond\n" }, { kind: "integrated", pending: "base line\nsecond\n" }])("removes a base file that matches a local ignore rule after a $kind integration", async ({ kind, pending }) => {
    const world = await divergentWorld(async (path) => { await writeFile(join(path, "README.md"), "base\nsecond\n"); await writeInto(path, "config/app.sample", "sample\n"); });
    worlds.push(world);
    await ignoreLocally(world, "*.sample\n");
    git(world.path, "switch", "-q", "base");
    git(world.path, "add", "-f", "config/app.sample");
    git(world.path, "commit", "-q", "--allow-empty", "-m", "sample");
    const baseSha = git(world.path, "rev-parse", "HEAD");
    git(world.path, "switch", "-q", "work");
    await writeFile(join(world.path, "README.md"), pending);
    const before = await folderState(world.path);
    const integrator = integratorFor({ ...world, baseSha });
    expect((await integrator.begin(targetFor(world))).kind).toBe(kind);
    expect(existsSync(join(world.path, "config/app.sample"))).toBe(true);
    expect(await integrator.restore(referenceFor({ ...world, baseSha }, ["README.md"]))).toBe(true);
    expect(existsSync(join(world.path, "config"))).toBe(false);
    expect(await folderState(world.path)).toEqual(before);
  });

  it("has nothing to undo when no copy was ever saved", async () => {
    const world = await conflictWorld();
    const before = await folderState(world.path);
    expect(await integratorFor(world).restore(referenceFor(world, []))).toBe(true);
    expect(await folderState(world.path)).toEqual(before);
  });

  it.each([
    { label: "git is locked", breakIt: (path: string) => writeFile(join(path, ".git", "index.lock"), "") },
    { label: "the work branch is open in another worktree", breakIt: async (path: string) => { git(path, "switch", "-q", "-c", "elsewhere"); git(path, "worktree", "add", "-q", join(path, "..", "second"), "work"); } },
    { label: "the folder is gone", breakIt: (path: string) => rm(path, { recursive: true, force: true }) },
  ])("reports failure when $label", async ({ breakIt }) => {
    const world = await conflictWorld();
    const integrator = integratorFor(world);
    await integrator.begin(targetFor(world));
    await breakIt(world.path);
    expect(await integrator.restore(referenceFor(world, ["README.md"]))).toBe(false);
  });
});

async function tracked(files: string[]) {
  const world = await bringing(files);
  worlds.push(world);
  return world;
}

describe("GitBaseIntegrator restoration never removes through links", () => {
  it.each(WORK_SHAPES)("restores when the work has $label", async ({ brought, prepare, act }) => {
    const world = await tracked(brought);
    const guarded = await prepare(world);
    const before = await folderState(world.path);
    const integrator = integratorFor(world);
    expect((await integrator.begin(targetFor(world))).kind).toBe("conflict");
    await act?.(world);
    expect(await integrator.restore(referenceFor(world, []))).toBe(true);
    expect(await folderState(world.path)).toEqual(before);
    await expectKept(guarded);
  });

  it.each(SWAPPED_FOLDERS)("keeps the link target when the session swaps a brought folder for a link to $label", async ({ folder, at }) => {
    const world = await tracked([`${at}/x.txt`]);
    if (at === "kept") await writeInto(world.path, "kept/inside.txt", "work\n");
    await writeFile(join(world.path, "new.txt"), "new\n");
    const before = await folderState(world.path);
    const integrator = integratorFor(world);
    expect((await integrator.begin(targetFor(world))).kind).toBe("integrated");
    await rm(join(world.path, at), { recursive: true });
    const guarded = await linkTo(world, { at, folder, files: ["x.txt", "inside.txt"] });
    expect(await integrator.restore(referenceFor(world, []))).toBe(true);
    expect(await folderState(world.path)).toEqual(before);
    await expectKept(guarded);
  });

  it("restores the work folder after the session replaced it with the file the base brought", async () => {
    const world = await tracked(["thing"]);
    await writeInto(world.path, "thing/x.txt", "work\n");
    const before = await folderState(world.path);
    const integrator = integratorFor(world);
    expect((await integrator.begin(targetFor(world))).kind).toBe("conflict");
    await rm(join(world.path, "thing"), { recursive: true, force: true });
    await writeFile(join(world.path, "thing"), "base\n");
    expect(await integrator.restore(referenceFor(world, ["thing"]))).toBe(true);
    expect(await folderState(world.path)).toEqual(before);
  });
});
