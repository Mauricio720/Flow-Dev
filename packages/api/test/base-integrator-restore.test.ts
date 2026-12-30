import { afterEach, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { divergentWorld, folderState, git, integratorFor, referenceFor, restorableWorld, targetFor, writeInto } from "./base-integrator-support";

const TRIED = "refs/flow-dev/integracao/integration-1/tentativa";
const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

async function conflictWorld() {
  const world = await restorableWorld();
  worlds.push(world);
  return world;
}

const commitAll = (path: string) => { git(path, "add", "-A"); git(path, "commit", "-q", "-m", "session"); };

const SESSION_ACTIONS: { label: string; act: (path: string) => Promise<unknown> }[] = [
  { label: "created a file", act: (path) => writeInto(path, "session/deep/created.txt", "session\n") },
  { label: "committed", act: async (path) => { await writeInto(path, "session/deep/created.txt", "session\n"); commitAll(path); } },
  { label: "switched branch and committed", act: async (path) => { git(path, "switch", "-q", "-c", "elsewhere"); await writeInto(path, "session/deep/created.txt", "session\n"); commitAll(path); } },
  { label: "detached HEAD", act: async (path) => { git(path, "checkout", "-q", "--detach"); await writeInto(path, "session/deep/created.txt", "session\n"); } },
  { label: "left a merge unfinished", act: async (path) => { commitAll(path); git(path, "merge", "--no-commit", "--no-ff", "-s", "ours", "base"); } },
  { label: "turned a folder into a file", act: async (path) => { await rm(join(path, "kept"), { recursive: true }); await writeFile(join(path, "kept"), "session\n"); } },
  { label: "stopped ignoring a local file", act: (path) => writeFile(join(path, ".gitignore"), "") },
  { label: "turned a file into a folder", act: async (path) => { await rm(join(path, "local.txt")); await writeInto(path, "local.txt/inside.txt", "session\n"); } },
  { label: "hid its file behind a new ignore rule", act: async (path) => { await writeFile(join(path, ".gitignore"), "session/\n"); await writeInto(path, "session/deep/created.txt", "session\n"); } },
];

describe("GitBaseIntegrator conflict restoration", () => {
  it.each(SESSION_ACTIONS)("restores the folder after the session $label", async ({ act }) => {
    const world = await conflictWorld();
    const before = await folderState(world.path);
    const integrator = integratorFor(world);
    expect((await integrator.begin(targetFor(world))).kind).toBe("conflict");
    await act(world.path);
    expect(await integrator.restore(referenceFor(world, ["README.md"]))).toBe(true);
    expect(await folderState(world.path)).toEqual(before);
    expect(existsSync(join(world.path, "session"))).toBe(false);
    expect(existsSync(join(world.path, ".git", "MERGE_HEAD"))).toBe(false);
    expect(await readFile(join(world.path, ".env"), "utf8")).toBe("secret\n");
    expect(await readFile(join(world.path, "secret.key"), "utf8")).toBe("key\n");
    expect((await integrator.begin(targetFor(world))).kind).toBe("conflict");
  });

  it("keeps the discarded work in the attempt until discard removes every reference", async () => {
    const world = await conflictWorld();
    const integrator = integratorFor(world);
    await integrator.begin(targetFor(world));
    await writeFile(join(world.path, ".gitignore"), "hidden.txt\n");
    await writeFile(join(world.path, "hidden.txt"), "hidden work\n");
    await writeFile(join(world.path, "README.md"), "discarded resolution\n");
    expect(await integrator.restore(referenceFor(world, ["README.md"]))).toBe(true);
    expect(existsSync(join(world.path, "hidden.txt"))).toBe(false);
    expect(git(world.path, "show", `${TRIED}:hidden.txt`)).toBe("hidden work");
    expect(git(world.path, "show", `${TRIED}:README.md`)).toBe("discarded resolution");
    await integrator.discard({ checkoutRoot: world.path, ids: ["integration-1"] });
    expect(git(world.path, "for-each-ref", "--format=%(refname)", "refs/flow-dev/integracao/integration-1/")).toBe("");
  });

  it.each([{ own: false }, { own: true }])("restores everything after the branch moved and the result was not recorded, own commit: $own", async ({ own }) => {
    const world = await divergentWorld((path) => writeFile(join(path, "README.md"), "base\nsecond\n"), own ? (path) => writeFile(join(path, "own.txt"), "own\n") : undefined);
    worlds.push(world);
    await writeFile(join(world.path, "README.md"), "work\nsecond\n");
    const before = await folderState(world.path);
    const integrator = integratorFor(world);
    await integrator.begin(targetFor(world));
    await writeFile(join(world.path, "README.md"), "resolved\nsecond\n");
    expect((await integrator.complete(referenceFor(world, ["README.md"]))).kind).toBe("resolved");
    expect(await integrator.restore(referenceFor(world, ["README.md"]))).toBe(true);
    expect(await folderState(world.path)).toEqual(before);
    expect((await integrator.check(targetFor(world))).kind).toBe("conflict");
  });
});
