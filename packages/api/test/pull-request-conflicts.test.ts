import { afterEach, describe, expect, it, vi } from "vitest";
import { PullRequestConflicts } from "../src/application/services/worktrees/pullRequestConflicts";
import { pullRequestWorld, readConflicts, tracedCommands } from "./pull-request-merge-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";

afterEach(async () => { vi.restoreAllMocks(); vi.unstubAllEnvs(); await cleanupTerminalFolders(); });

describe("pull request conflicts", () => {
  it("attributes only conflicts with the worktree and ignores its own branch", async () => {
    const conflictingFiles = vi.fn(async ({ numbers }: { numbers: number[] }) => ({ compared: numbers.map((number) => ({ number, files: number === 90 ? ["src/b.ts"] : [] })), complete: true }));
    const service = new PullRequestConflicts({
      auth: { accessToken: async () => "user-token" } as never,
      gateway: { listOpen: async () => [{ number: 90, title: "Other work", headBranch: "feature" }, { number: 91, title: "Self", headBranch: "flow/issue-41" }] },
      merge: { conflictingFiles } as never,
    });
    const result = await service.read({ actorId: "operator", checkoutRoot: "/repo", path: "/worktree", repository: { owner: "acme", name: "repo" }, baseBranch: "main", workBranch: "flow/issue-41" });
    expect(result).toEqual([{ number: 90, title: "Other work", files: ["src/b.ts"] }]);
    expect(conflictingFiles).toHaveBeenCalledOnce();
    expect(conflictingFiles.mock.calls[0]![0].numbers).toEqual([90]);
  });

  it("returns null when GitHub authorization fails", async () => {
    const service = new PullRequestConflicts({
      auth: { accessToken: async () => "user-token" } as never,
      gateway: { listOpen: async () => { throw new Error("Forbidden"); } },
      merge: { conflictingFiles: async () => ({ compared: [], complete: true }) } as never,
    });
    await expect(service.read({ actorId: "operator", checkoutRoot: "/repo", path: "/worktree", repository: { owner: "acme", name: "repo" }, baseBranch: "main", workBranch: "flow/issue-41" })).resolves.toBeNull();
  });

  it.each([
    ["keeps the conflicts found when another pull request could not be compared", [{ number: 90, files: ["src/b.ts"] }], [{ number: 90, title: "Other work", files: ["src/b.ts"] }]],
    ["says nothing was checked when a comparison failed and none conflicted", [{ number: 90, files: [] }], null],
  ])("%s", async (_name, compared, expected) => {
    const service = new PullRequestConflicts({
      auth: { accessToken: async () => "user-token" } as never,
      gateway: { listOpen: async () => [{ number: 90, title: "Other work", headBranch: "feature" }, { number: 92, title: "Gone", headBranch: "gone" }] },
      merge: { conflictingFiles: async () => ({ compared, complete: false }) },
    });
    await expect(service.read({ actorId: "operator", checkoutRoot: "/repo", path: "/worktree", repository: { owner: "acme", name: "repo" }, baseBranch: "main", workBranch: "flow/issue-41" })).resolves.toEqual(expected);
  });
});

describe("pull request conflicts with git", () => {
  it("V-09b and V-09i compare through a remote of another name, fetching the base and the pull requests once", async () => {
    const world = await pullRequestWorld();
    let result: unknown;
    let fetchBase: ReturnType<typeof readConflicts>["fetchBase"];
    const commands = await tracedCommands(world, async () => {
      const run = readConflicts(world, [90, 91]);
      fetchBase = run.fetchBase;
      result = await run.read;
    });
    expect(result).toEqual([{ number: 90, title: "PR 90", files: ["b.ts"] }]);
    expect(fetchBase!).toHaveBeenCalledOnce();
    expect(commands("fetch").filter((line) => line.includes("refs/pull/"))).toEqual([expect.stringMatching(/refs\/pull\/90\/head refs\/pull\/91\/head/)]);
    expect(commands("ls-remote").filter((line) => line.includes("refs/pull/"))).toHaveLength(1);
    expect(git(world.clone, ["for-each-ref", "--format=%(refname)", "refs/flow-dev", "refs/pull"])).toBe("");
  });

  it("keeps a found conflict when one pull request has no published head", async () => {
    const world = await pullRequestWorld();
    expect(await readConflicts(world, [93, 90]).read).toEqual([{ number: 90, title: "PR 90", files: ["b.ts"] }]);
    expect(await readConflicts(world, [93, 91]).read).toBeNull();
  });

  it("runs no git command without other pull requests", async () => {
    const world = await pullRequestWorld();
    let result: unknown;
    const commands = await tracedCommands(world, async () => { result = await readConflicts(world, []).read; });
    expect(result).toEqual([]);
    expect([...commands("fetch"), ...commands("ls-remote")]).toEqual([]);
  });

  it("V-09d stops the work when the controlled clock passes the limit", async () => {
    const world = await pullRequestWorld();
    let clock = 0;
    let result: unknown;
    const commands = await tracedCommands(world, async () => { result = await readConflicts(world, [90, 91], { now: () => (clock += 3_000) }).read; });
    expect(result).toBeNull();
    expect(commands("merge-tree")).toEqual([]);
  });
});
