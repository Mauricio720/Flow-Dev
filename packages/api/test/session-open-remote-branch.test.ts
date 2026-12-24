import { afterEach, describe, expect, it } from "vitest";
import { access, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { taskReviewCycles, taskTerminalSessions, taskMachines } from "../src/infra/database/schema";
import { createTerminalLauncher } from "../src/infra/terminalComposition";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { HARNESS_NOW } from "./terminal-harness";
import { PROJECT_REMOTE, cleanupTerminalFolders, openInput } from "./terminal-support";
import { ISSUE_BRANCH, git, githubOf, openSession, preflightOf, refusalOf, worktreeWorld, type WorktreeWorld } from "./worktree-support";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const UNREACHABLE_REMOTE = "http://127.0.0.1:1/";
const UNAVAILABLE_MESSAGE = "Não foi possível consultar a branch no GitHub: sem rede.";

async function publishIssueBranch(world: WorktreeWorld) {
  git(world.clone, ["switch", "-q", "-c", "elsewhere"]);
  await writeFile(join(world.clone, "feature.md"), "feito em outra máquina\n");
  git(world.clone, ["add", "feature.md"]);
  git(world.clone, ["commit", "-q", "-m", "feature"]);
  const sha = git(world.clone, ["rev-parse", "HEAD"]);
  git(world.clone, ["push", "-q", githubOf(world.clone), `elsewhere:${ISSUE_BRANCH}`]);
  git(world.clone, ["switch", "-q", "-"]);
  git(world.clone, ["branch", "-q", "-D", "elsewhere"]);
  return sha;
}

function takeGithubDown(world: WorktreeWorld) {
  git(world.clone, ["config", "--unset", `url.${githubOf(world.clone)}.insteadOf`]);
  git(world.clone, ["config", `url.${UNREACHABLE_REMOTE}.insteadOf`, PROJECT_REMOTE]);
}

async function expectNothingCreated(world: WorktreeWorld) {
  expect(git(world.clone, ["branch", "--list", ISSUE_BRANCH])).toBe("");
  await expect(access(world.worktree)).rejects.toThrow();
  expect(await world.setup.database.select().from(taskTerminalSessions)).toHaveLength(0);
  expect(await world.setup.database.select().from(taskMachines)).toHaveLength(0);
}

async function launchReview(world: WorktreeWorld) {
  const choice = { agent: "claude", model: "sonnet", effort: "high" } as const;
  const [cycle] = await world.setup.database.insert(taskReviewCycles).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: machineIdentity(), startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "claude", executorModel: "opus", executorEffort: "max", tasksFolder: "docs/specs/login", partial: false }).returning();
  const launcher = createTerminalLauncher(world.setup.database, { env: world.harness.env, context: world.harness.context, hostId: machineIdentity(), now: () => HARNESS_NOW, tools: { has: async () => true } });
  return launcher.launch({ actorId: world.setup.ownerId, taskId: world.setup.taskId, projectId: world.setup.project.id, requestKey: crypto.randomUUID(), purpose: "review", reviewCycleId: cycle!.id, choice, prompt: "Revise a feature." });
}

describe("opening a session when the branch of the issue is not on this machine", () => {
  it("V-09a starts the worktree from the branch that only exists on GitHub", async () => {
    const world = await worktreeWorld();
    const sha = await publishIssueBranch(world);
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(sha);
    expect(git(world.worktree, ["branch", "--show-current"])).toBe(ISSUE_BRANCH);
    await access(join(world.worktree, "feature.md"));
  });

  it("V-09b creates the branch from the current commit of the clone when it exists nowhere", async () => {
    const world = await worktreeWorld();
    await openSession(world);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(git(world.clone, ["rev-parse", "HEAD"]));
    expect(git(world.worktree, ["branch", "--show-current"])).toBe(ISSUE_BRANCH);
  });

  it("V-09c refuses without acceptance when GitHub is down, and starts from the current commit with it", async () => {
    const world = await worktreeWorld();
    takeGithubDown(world);
    const error = await refusalOf(openSession(world));
    expect(error).toMatchObject({ code: "PRECONDITION_FAILED", message: UNAVAILABLE_MESSAGE });
    expect(error.cause?.reason).toBe("machine_remote_unavailable");
    await expectNothingCreated(world);
    await world.harness.caller.terminal.open(openInput(world.setup, { acceptHeadBase: true }) as never);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(git(world.clone, ["rev-parse", "HEAD"]));
  });

  it("V-09d fails an automatic opening with the reason and creates no branch", async () => {
    const world = await worktreeWorld();
    takeGithubDown(world);
    await expect(launchReview(world)).rejects.toMatchObject({ reason: "machine_remote_unavailable", fieldErrors: { reason: "sem rede" } });
    expect(git(world.clone, ["branch", "--list", ISSUE_BRANCH])).toBe("");
    expect(await world.setup.database.select().from(taskTerminalSessions)).toHaveLength(0);
  });

  it("V-09e opens from the local branch without looking at the remote", async () => {
    const world = await worktreeWorld();
    git(world.clone, ["branch", ISSUE_BRANCH]);
    takeGithubDown(world);
    expect(await preflightOf(world)).toMatchObject({ worktree: { state: "from_branch" } });
    await openSession(world);
    expect(git(world.worktree, ["branch", "--show-current"])).toBe(ISSUE_BRANCH);
  });

  it("V-09f tells the preflight that the branch comes from GitHub or that GitHub could not be reached", async () => {
    const world = await worktreeWorld();
    await publishIssueBranch(world);
    expect(await preflightOf(world)).toMatchObject({ worktree: { state: "from_remote", branch: ISSUE_BRANCH } });
    takeGithubDown(world);
    expect(await preflightOf(world)).toMatchObject({ worktree: { state: "remote_unavailable" } });
    await expectNothingCreated(world);
  });
});
