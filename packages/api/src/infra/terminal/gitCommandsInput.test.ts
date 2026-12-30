import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runGit, runGitWithInput } from "./gitCommands";

const CALLS = 20;
const LARGE_INPUT = "x\n".repeat(4 * 1024 * 1024);
const HASH_FROM_INPUT = ["hash-object", "--stdin"];
let repository = "";

beforeAll(async () => {
  repository = await mkdtemp(join(tmpdir(), "flow-git-input-"));
  await runGit(repository, ["init", "-q"]);
});
afterAll(() => rm(repository, { recursive: true, force: true }));

describe("runGitWithInput", () => {
  it("answers ok false in a missing folder, without an unhandled error", async () => {
    const calls = Array.from({ length: CALLS }, () => runGitWithInput(join(repository, "missing"), HASH_FROM_INPUT, LARGE_INPUT));
    for (const result of await Promise.all(calls)) expect(result).toMatchObject({ ok: false, exitCode: 128, stderr: expect.stringContaining("cannot change to") });
  });

  it("answers ok false when Git succeeds without reading the whole input", async () => {
    expect(await runGitWithInput(repository, ["rev-parse", "--git-dir"], LARGE_INPUT)).toMatchObject({ ok: false, stderr: expect.stringContaining("EPIPE") });
  });

  it("delivers a large input that Git reads to the end", async () => {
    expect(await runGitWithInput(repository, HASH_FROM_INPUT, LARGE_INPUT)).toMatchObject({ ok: true, stdout: expect.stringMatching(/^[0-9a-f]{40}\n$/) });
  });

  it("accepts an empty input", async () => {
    expect(await runGitWithInput(repository, HASH_FROM_INPUT, "")).toEqual({ ok: true, stdout: "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391\n" });
  });
});
