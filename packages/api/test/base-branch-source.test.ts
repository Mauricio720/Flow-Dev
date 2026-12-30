import { afterEach, describe, expect, it } from "vitest";
import type { RemoteBranchReader } from "../src/application/worktrees/remoteBranch";
import { GitBaseBranchSource } from "../src/infra/worktrees/gitBaseBranchSource";
import { GitRemoteBranchReader } from "../src/infra/worktrees/gitRemoteBranchReader";
import { remoteRepository } from "./remote-repository-support";

const worlds: Awaited<ReturnType<typeof remoteRepository>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.cleanup())); });

describe("GitBaseBranchSource", () => {
  it("repeats a failed fetch and reads the real remote branch on the next attempt", async () => {
    const world = await remoteRepository();
    worlds.push(world);
    const baseSha = gitRemote(world.bare, "refs/heads/main");
    let fetches = 0;
    const source = new GitBaseBranchSource(5_000, (lookupMs, fetchMs) => retryOnce(lookupMs, fetchMs, () => ++fetches));
    expect(await source.fetch(target(world))).toEqual({ kind: "fetched", ref: "refs/remotes/upstream/main", sha: baseSha });
    expect(fetches).toBe(2);
  });

  it("returns missing when the remote does not contain the base branch", async () => {
    const world = await remoteRepository();
    worlds.push(world);
    expect(await new GitBaseBranchSource().fetch({ ...target(world), baseBranch: "missing" })).toEqual({ kind: "missing" });
  });

  it("returns unavailable after two failed remote lookups", async () => {
    const world = await remoteRepository();
    worlds.push(world);
    let attempts = 0;
    const source = new GitBaseBranchSource(1_000, () => ({
      async lookup() { attempts += 1; return { kind: "unavailable", reason: "no_network" }; },
      async fetch() { return { kind: "unavailable", reason: "no_network" }; },
    }));
    expect(await source.fetch(target(world))).toEqual({ kind: "unavailable", reason: "no_network" });
    expect(attempts).toBe(2);
  });
});

function retryOnce(lookupMs: number, fetchMs: number, nextAttempt: () => number): RemoteBranchReader {
  const reader = new GitRemoteBranchReader(lookupMs, fetchMs);
  return {
    lookup: (input) => reader.lookup(input),
    async fetch(input) {
      if (nextAttempt() === 1) return { kind: "unavailable", reason: "git_failed" };
      return reader.fetch(input);
    },
  };
}

function target(world: Awaited<ReturnType<typeof remoteRepository>>) {
  return { checkoutRoot: world.checkoutRoot, repository: "acme/shop", baseBranch: "main" };
}

function gitRemote(directory: string, ref: string) {
  return execFileSync("git", ["--git-dir", directory, "rev-parse", ref], { encoding: "utf8" }).trim();
}
import { execFileSync } from "node:child_process";
