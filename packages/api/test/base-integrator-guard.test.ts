import { afterEach, describe, expect, it } from "vitest";
import { lstat, readFile, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { divergentWorld, git, ignoreLocally, integratorFor, targetFor, writeInto } from "./base-integrator-support";

const worlds: Awaited<ReturnType<typeof divergentWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

async function world(baseChange: (path: string) => Promise<unknown>, workChange?: (path: string) => Promise<unknown>) {
  const created = await divergentWorld(baseChange, workChange);
  worlds.push(created);
  return created;
}

const baseFile = (path: string) => writeFile(join(path, "base.txt"), "base\n");
const begin = (target: Awaited<ReturnType<typeof world>>) => integratorFor(target).begin(targetFor(target));

describe("GitBaseIntegrator.begin guards", () => {
  it("recalculates once when the worktree changes before application", async () => {
    const created = await world(baseFile);
    let changed = false;
    const integrator = integratorFor(created, async () => { if (!changed) { changed = true; await writeFile(join(created.path, "during.txt"), "during\n"); } });
    expect(await integrator.begin(targetFor(created))).toEqual({ kind: "integrated", baseSha: created.baseSha, backupRef: expect.stringMatching(/^refs\/flow-dev\/integracao\/.+\/antes$/), mergedTree: expect.stringMatching(/^[0-9a-f]{40}$/) });
    expect(git(created.path, "status", "--porcelain")).toContain("?? during.txt");
  });

  it("refuses when the worktree changes during both attempts, keeping the edits", async () => {
    const created = await world(baseFile);
    let attempt = 0;
    const integrator = integratorFor(created, async () => { attempt += 1; await writeFile(join(created.path, `during-${attempt}.txt`), "during\n"); });
    expect((await integrator.begin(targetFor(created))).kind).toBe("refused");
    expect(git(created.path, "rev-parse", "HEAD")).toBe(created.head);
    expect(git(created.path, "status", "--porcelain")).toBe("?? during-1.txt\n?? during-2.txt");
  });

  it.each([
    { label: "an ignored file", ignored: ".env", local: ".env", base: ".env" },
    { label: "an ignored file where the base needs a folder", ignored: "cache\n", local: "cache", base: "cache/data.txt" },
    { label: "an ignored folder where the base has a file", ignored: "out/\n", local: "out/result.txt", base: "out" },
    { label: "an ignored file inside a folder the base replaces", ignored: "*.log\n", local: "logs/today.log", base: "logs" },
    { label: "an ignored file inside an ignored folder", ignored: "dist/\n", local: "dist/app.js", base: "dist/app.js" },
  ])("refuses to overwrite $label", async ({ ignored, local, base }) => {
    const created = await world((path) => writeInto(path, base, "base\n"));
    await ignoreLocally(created, ignored);
    await writeInto(created.path, local, "local secret\n");
    expect(await begin(created)).toMatchObject({ kind: "refused", reason: expect.stringContaining("arquivo ignorado") });
    expect(await readFile(join(created.path, local), "utf8")).toBe("local secret\n");
    expect(git(created.path, "rev-parse", "HEAD")).toBe(created.head);
  });

  it("refuses to replace an ignored link with a base folder", async () => {
    const created = await world((path) => writeInto(path, "modules/a.js", "base\n"));
    await ignoreLocally(created, "modules\n");
    await symlink(created.root, join(created.path, "modules"));
    expect(await begin(created)).toEqual({ kind: "refused", reason: "A base sobrescreveria o arquivo ignorado modules." });
    expect((await lstat(join(created.path, "modules"))).isSymbolicLink()).toBe(true);
  });

  it("writes a new base file beside ignored content without touching it", async () => {
    const created = await world((path) => writeInto(path, "dist/new.js", "base\n"));
    await ignoreLocally(created, "dist/\n");
    await writeInto(created.path, "dist/app.js", "local\n");
    expect((await begin(created)).kind).toBe("integrated");
    expect(await readFile(join(created.path, "dist/app.js"), "utf8")).toBe("local\n");
    expect(await readFile(join(created.path, "dist/new.js"), "utf8")).toBe("base\n");
  });

  it("sees a same-size edit made right after a commit", async () => {
    for (let round = 0; round < 15; round += 1) {
      const created = await world(baseFile);
      await writeFile(join(created.path, "shared.txt"), "shared ORIGINAL\n");
      expect((await begin(created)).kind).toBe("integrated");
      expect(await readFile(join(created.path, "shared.txt"), "utf8")).toBe("shared ORIGINAL\n");
    }
  });
});
