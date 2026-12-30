import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { vi } from "vitest";
import { PullRequestConflicts } from "../src/application/services/worktrees/pullRequestConflicts";
import { GitBaseBranchSource } from "../src/infra/worktrees/gitBaseBranchSource";
import { GitPullRequestMerge } from "../src/infra/worktrees/gitPullRequestMerge";
import { committedClone, git, githubOf } from "./worktree-support";

async function commitFiles(clone: string, files: Record<string, string>, message: string) {
  for (const [name, content] of Object.entries(files)) await writeFile(join(clone, name), content);
  git(clone, ["add", ...Object.keys(files)]);
  git(clone, ["commit", "-qm", message]);
}

async function publishPullRequest(clone: string, number: number, files: Record<string, string>) {
  git(clone, ["switch", "-q", "-c", `pr-${number}`, "start"]);
  await commitFiles(clone, files, `pr ${number}`);
  git(clone, ["push", "-q", githubOf(clone), `pr-${number}:refs/pull/${number}/head`]);
}

export async function pullRequestWorld() {
  const clone = await committedClone();
  git(clone, ["remote", "rename", "origin", "github"]);
  const base = git(clone, ["branch", "--show-current"]);
  await commitFiles(clone, { "a.ts": "a\n", "b.ts": "b\n", "c.ts": "c\n" }, "files");
  git(clone, ["branch", "start"]);
  await publishPullRequest(clone, 90, { "a.ts": "pr a\n", "b.ts": "pr b\n" });
  await publishPullRequest(clone, 91, { "c.ts": "pr c\n" });
  git(clone, ["switch", "-q", base]);
  await commitFiles(clone, { "a.ts": "base a\n" }, "base moves");
  git(clone, ["push", "-q", "github", base]);
  git(clone, ["reset", "-q", "--hard", "start"]);
  const worktree = join(dirname(clone), "work");
  git(clone, ["worktree", "add", "-q", "-b", "flow/issue-41", worktree, "start"]);
  await writeFile(join(worktree, "a.ts"), "work a\n");
  await writeFile(join(worktree, "b.ts"), "work b\n");
  return { clone, worktree, base };
}

type World = Awaited<ReturnType<typeof pullRequestWorld>>;

export function readConflicts(world: World, numbers: number[], options: { now?: () => number } = {}) {
  const fetchBase = vi.spyOn(GitBaseBranchSource.prototype, "fetch");
  const merge = new GitPullRequestMerge((deadlineMs) => new GitBaseBranchSource(deadlineMs), options.now);
  const listOpen = async () => numbers.map((number) => ({ number, title: `PR ${number}`, headBranch: `pr-${number}` }));
  const service = new PullRequestConflicts({ auth: { accessToken: async () => "user-token" } as never, gateway: { listOpen }, merge, now: options.now });
  const read = service.read({ actorId: "operator", checkoutRoot: world.clone, path: world.worktree, repository: { owner: "acme", name: "private" }, baseBranch: world.base, workBranch: "flow/issue-41" });
  return { read, fetchBase };
}

export async function tracedCommands(world: World, run: () => Promise<unknown>) {
  const trace = join(dirname(world.clone), `trace-${crypto.randomUUID()}.log`);
  vi.stubEnv("GIT_TRACE", trace);
  await run();
  vi.unstubAllEnvs();
  const lines = (await readFile(trace, "utf8").catch(() => "")).split("\n");
  return (command: string) => lines.filter((line) => line.includes(`built-in: git ${command} `));
}
