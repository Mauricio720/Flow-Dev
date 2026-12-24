import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GitCodeFingerprint } from "../src/infra/worktrees/gitCodeFingerprint";
import { createFingerprintRepository, indexLargeExcludedPaths } from "./git-code-fingerprint-support";
import "./git-code-fingerprint-ignored.test";

const roots: string[] = [];
const TEMP_PREFIX = "flow-code-tree-";
const fingerprint = new GitCodeFingerprint();
const git = (cwd: string, args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))); });

const repository = (committed = true) => createFingerprintRepository((root) => roots.push(root), committed);

describe("GitCodeFingerprint", () => {
  it("changes for edited, created and removed code, then returns to the original tree", async () => {
    const root = await repository();
    const original = await fingerprint.read(root);
    await writeFile(join(root, "src.ts"), "export const value = 2;\n");
    expect(await fingerprint.read(root)).not.toBe(original);
    await writeFile(join(root, "src.ts"), "export const value = 1;\n");
    expect(await fingerprint.read(root)).toBe(original);
    await writeFile(join(root, "new.ts"), "export {};\n");
    expect(await fingerprint.read(root)).not.toBe(original);
    await rm(join(root, "new.ts"));
    expect(await fingerprint.read(root)).toBe(original);
    await rm(join(root, "src.ts"));
    expect(await fingerprint.read(root)).not.toBe(original);
    await writeFile(join(root, "src.ts"), "export const value = 1;\n");
    expect(await fingerprint.read(root)).toBe(original);
  });

  it("ignores Markdown, root docs, flow spec and ignored files but includes nested package docs code", async () => {
    const root = await repository();
    const original = await fingerprint.read(root);
    await writeFile(join(root, "README.md"), "readme\n");
    await mkdir(join(root, "docs"), { recursive: true });
    await writeFile(join(root, "docs", "x.ts"), "export {};\n");
    await mkdir(join(root, ".flow-spec"), { recursive: true });
    await writeFile(join(root, ".flow-spec", "r.txt"), "spec\n");
    await writeFile(join(root, "ignored.txt"), "ignored\n");
    expect(await fingerprint.read(root)).toBe(original);
    await mkdir(join(root, "packages/x/docs"), { recursive: true });
    await writeFile(join(root, "packages/x/docs/a.ts"), "export const nested = true;\n");
    expect(await fingerprint.read(root)).not.toBe(original);
  });

  it("returns the same tree before and after committing identical staged and unstaged content", async () => {
    const root = await repository();
    const initial = await fingerprint.read(root);
    await writeFile(join(root, "src.ts"), "export const value = 2;\n");
    git(root, ["add", "src.ts"]);
    const staged = await fingerprint.read(root);
    await writeFile(join(root, "new.ts"), "export {};\n");
    const pending = await fingerprint.read(root);
    git(root, ["add", "new.ts"]);
    git(root, ["commit", "-q", "-m", "same tree"]);
    expect(await fingerprint.read(root)).toBe(pending);
    expect(staged).not.toBe(initial);
  });

  it("handles an index above 1 MB and ignores Markdown changes", async () => {
    const root = await repository();
    expect(indexLargeExcludedPaths(root)).toBeGreaterThan(1024 * 1024);
    const original = await fingerprint.read(root);
    expect(original).toMatch(/^[0-9a-f]{40}$/);
    await writeFile(join(root, "CHANGELOG.md"), "updated\n");
    expect(await fingerprint.read(root)).toBe(original);
  });

  it("preserves the real status, index, branch and HEAD and removes its temporary index", async () => {
    const root = await repository();
    await writeFile(join(root, "staged.ts"), "export {};\n");
    git(root, ["add", "staged.ts"]);
    await writeFile(join(root, "src.ts"), "export const value = 9;\n");
    await writeFile(join(root, "new.ts"), "export {};\n");
    const index = resolve(root, git(root, ["rev-parse", "--git-path", "index"]));
    const before = { status: git(root, ["status", "--porcelain"]), index: await readFile(index), branch: git(root, ["branch", "--show-current"]), head: git(root, ["rev-parse", "HEAD"]) };
    const temporaryBefore = (await readdir(tmpdir())).filter((name) => name.startsWith(TEMP_PREFIX));
    expect(await fingerprint.read(root)).toMatch(/^[0-9a-f]{40}$/);
    const temporaryAfter = (await readdir(tmpdir())).filter((name) => name.startsWith(TEMP_PREFIX));
    expect({ status: git(root, ["status", "--porcelain"]), index: await readFile(index), branch: git(root, ["branch", "--show-current"]), head: git(root, ["rev-parse", "HEAD"]) }).toEqual(before);
    expect(temporaryAfter).toEqual(temporaryBefore);
  });
  it("returns null outside Git and supports repositories without an initial commit", async () => {
    const root = await mkdtemp(join(tmpdir(), "git-code-fingerprint-empty-"));
    roots.push(root);
    const noCommit = await repository(false);
    expect(await fingerprint.read(join(root, "missing"))).toBeNull();
    expect(await fingerprint.read(root)).toBeNull();
    const first = await fingerprint.read(noCommit);
    expect(first).toMatch(/^[0-9a-f]{40}$/);
    await writeFile(join(noCommit, "new.ts"), "export {};\n");
    expect(await fingerprint.read(noCommit)).not.toBe(first);
  });
});
