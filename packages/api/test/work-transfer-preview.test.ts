import { afterEach, describe, expect, it } from "vitest";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { agentAccounts, taskAgentAccounts, taskMachines, taskWorktreeChoices } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, PROJECT_REMOTE } from "./terminal-support";
import { CASA } from "./two-machines-support";
import { UNREACHABLE_REMOTE, commitFile, configureNotebook, machineApi, pushIssueCommits, twoMachines, type TwoMachines } from "./work-transfer-machines-support";
import { ISSUE_BRANCH, git, refusalOf } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function ready() {
  const world = await twoMachines();
  await configureNotebook(world);
  return world;
}

async function expectStillInCasa(world: TwoMachines, operation: Promise<unknown>, reason: string) {
  const error = await refusalOf(operation);
  expect(error.cause?.reason).toBe(reason);
  const [owner] = await world.setup.database.select().from(taskMachines).where(eq(taskMachines.taskId, world.setup.taskId));
  expect(owner).toMatchObject({ hostId: CASA, version: 1 });
  return error;
}

function takeGithubDown(world: TwoMachines) {
  git(world.notebook, ["config", "--unset", `url.${world.bare}.insteadOf`]);
  git(world.notebook, ["config", `url.${UNREACHABLE_REMOTE}.insteadOf`, PROJECT_REMOTE]);
}

async function chooseCasaAccount(world: TwoMachines) {
  const [account] = await world.setup.database.insert(agentAccounts).values({ ownerUserId: world.setup.ownerId, hostId: CASA, provider: "claude", label: "casa", status: "logged_in" }).returning();
  await world.setup.database.insert(taskAgentAccounts).values({ taskId: world.setup.taskId, provider: "claude", accountId: account!.id, chosenBy: world.setup.ownerId });
}

describe("what the transfer refuses and what the preview tells", () => {
  it("V-05k refuses when GitHub is down", async () => {
    const world = await ready();
    takeGithubDown(world);
    const error = await expectStillInCasa(world, machineApi(world).transfer(), "machine_remote_unavailable");
    expect(error.message).toBe("Não foi possível consultar a branch no GitHub: sem rede.");
  });

  it("V-05k asks to confirm a branch that is not on GitHub and then brings the work", async () => {
    const world = await ready();
    const api = machineApi(world);
    await expectStillInCasa(world, api.transfer(), "machine_branch_missing");
    expect(await api.transfer({ withoutRemote: true })).toMatchObject({ state: "here" });
    expect(git(world.worktree, ["branch", "--show-current"])).toBe(ISSUE_BRANCH);
  });

  it("V-05k refuses a diverged branch, naming the folder", async () => {
    const world = await ready();
    await pushIssueCommits(world, ["remote.md"]);
    git(world.notebook, ["switch", "-q", "-c", ISSUE_BRANCH]);
    const local = await commitFile(world.notebook, "local.md");
    git(world.notebook, ["switch", "-q", "main"]);
    const error = await expectStillInCasa(world, machineApi(world).transfer(), "machine_branch_diverged");
    expect(error.cause).toMatchObject({ fieldErrors: { path: world.worktree } });
    expect(git(world.notebook, ["rev-parse", ISSUE_BRANCH])).toBe(local);
  });

  it("V-05k refuses a folder that is behind with changes not committed", async () => {
    const world = await ready();
    git(world.notebook, ["worktree", "add", "-q", "-b", ISSUE_BRANCH, world.worktree]);
    await writeFile(join(world.worktree, "draft.md"), "sem commit\n");
    await pushIssueCommits(world, ["remote.md"]);
    const error = await expectStillInCasa(world, machineApi(world).transfer(), "machine_branch_diverged");
    expect(error.cause).toMatchObject({ fieldErrors: { path: world.worktree } });
  });

  it("V-05l shows the owner, the branch and only the notices that apply", async () => {
    const world = await ready();
    const api = machineApi(world);
    await world.setup.database.delete(taskWorktreeChoices);
    await world.setup.database.insert(taskWorktreeChoices).values({ taskId: world.setup.taskId, mode: "worktree", chosenByUserId: world.setup.ownerId });
    expect(await api.preview()).toEqual({ owner: { name: "casa", online: true, lastSeenAt: expect.any(String) }, destination: { name: "notebook", checkoutReady: true }, blockers: [], forceable: false, branch: { name: ISSUE_BRANCH, remote: "missing", reason: null, localExists: false }, notices: [], version: 1 });
    await world.setup.database.update(taskWorktreeChoices).set({ mode: "checkout" });
    await world.session({ status: "interrupted" });
    await chooseCasaAccount(world);
    await pushIssueCommits(world, ["remote.md"]);
    await world.session({ status: "running" });
    await world.silentFor(300);
    expect(await api.preview()).toMatchObject({ owner: { online: false }, blockers: [{ kind: "session", label: "Sessão rodando" }], forceable: true, branch: { remote: "found" }, notices: ["interrupted_sessions", "switches_to_worktree", "accounts_reset"] });
  });

  it("V-08d refuses without a configured folder, or with an invalid one", async () => {
    const world = await twoMachines();
    const api = machineApi(world);
    expect(await api.preview()).toMatchObject({ destination: { checkoutReady: false }, branch: { remote: "unavailable", reason: null, localExists: false } });
    await expectStillInCasa(world, api.transfer(), "checkout_missing");
    await configureNotebook(world, join(world.notebook, "nao-existe"));
    expect(await api.preview()).toMatchObject({ destination: { checkoutReady: false } });
    await expectStillInCasa(world, api.transfer(), "checkout_invalid");
  });
});
