import { appendFile, mkdir, rm, writeFile } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { GitCodeFingerprint } from "../src/infra/worktrees/gitCodeFingerprint";
import { createFingerprintRepository } from "./git-code-fingerprint-support";

const roots: string[] = [];
const fingerprint = new GitCodeFingerprint();

afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))); });

async function checkIgnoredDirectory(path: string, ignoreFile: string) {
  const root = await createFingerprintRepository((value) => roots.push(value));
  await appendFile(`${root}/${ignoreFile}`, `\n${path}/\n`);
  await mkdir(`${root}/${path}`, { recursive: true });
  await writeFile(`${root}/${path}/ignored.ts`, "export const ignored = 1;\n");
  const original = await fingerprint.read(root);
  await writeFile(`${root}/src.ts`, "export const value = 2;\n");
  const changedCode = await fingerprint.read(root);
  await writeFile(`${root}/${path}/ignored.ts`, "export const ignored = 2;\n");
  expect(original).not.toBeNull();
  expect(changedCode).not.toBe(original);
  expect(await fingerprint.read(root)).toBe(changedCode);
}

describe("GitCodeFingerprint ignored directories", () => {
  it("excludes docs ignored by .gitignore", async () => checkIgnoredDirectory("docs", ".gitignore"));
  it("excludes .flow-spec ignored by .git/info/exclude", async () => checkIgnoredDirectory(".flow-spec", ".git/info/exclude"));
});
