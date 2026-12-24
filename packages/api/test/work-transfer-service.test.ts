import { afterEach, describe, expect, it } from "vitest";
import { access, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { GitWorktreeTransferPreparer } from "../src/infra/worktrees/gitWorktreeTransferPreparer";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { taskMachines, taskTerminalMessages, taskTerminalSessions, taskWorktreeChoices } from "../src/infra/database/schema";
import type { WorktreeTransferPreparer } from "../src/application/worktrees/worktreeTransferPreparer";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { configureNotebook, machineApi, pushIssueCommits, twoMachines, type TwoMachines } from "./work-transfer-machines-support";
import { git, refusalOf } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function ownerOf(world: TwoMachines) {
  const [owner] = await world.setup.database.select().from(taskMachines).where(eq(taskMachines.taskId, world.setup.taskId));
  return { hostId: owner!.hostId, version: owner!.version };
}

async function ready() {
  const world = await twoMachines();
  await configureNotebook(world);
  return world;
}

async function expectRefusal(operation: Promise<unknown>, reason: string) {
  const error = await refusalOf(operation);
  expect(error.cause?.reason).toBe(reason);
  return error;
}

function preparerThatOpensInCasa(world: TwoMachines): WorktreeTransferPreparer {
  const real = new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector());
  return { prepare: async (input) => { const prepared = await real.prepare(input); await world.session({ status: "running" }); return prepared; } };
}

describe("bringing the work to this machine", () => {
  it("V-05h brings the pushed commits, blocks the previous owner and repeats without new effects", async () => {
    const world = await ready();
    const shas = await pushIssueCommits(world, ["a.md", "b.md", "c.md"]);
    await world.session({ status: "interrupted" });
    const api = machineApi(world);
    expect(await api.transfer()).toEqual({ state: "here", name: "notebook", version: 2, transferable: false });
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(shas[2]);
    expect(git(world.worktree, ["log", "--format=%H", "-3"]).split("\n")).toEqual([...shas].reverse());
    expect(await ownerOf(world)).toEqual({ hostId: NOTEBOOK, version: 2 });
    await expect(api.operateInCasa()).rejects.toMatchObject({ reason: "work_on_other_machine" });
    expect(await api.transfer()).toMatchObject({ state: "here", version: 2 });
    expect(await world.setup.database.select().from(taskTerminalMessages)).toHaveLength(1);
    expect(await world.setup.database.select().from(taskTerminalSessions)).toMatchObject([{ status: "ended", endReason: "machine_transfer" }]);
  });

  it("V-05i refuses a live owner even when forced, and forces a silent one only when asked", async () => {
    const world = await ready();
    await world.session({ status: "running" });
    const api = machineApi(world);
    const live = await expectRefusal(api.transfer({ force: true, withoutRemote: true }), "machine_transfer_active");
    expect(live).toMatchObject({ code: "CONFLICT", message: "Há uma sessão aberta em casa. Encerre-a antes de trazer o trabalho." });
    await world.silentFor(300);
    const silent = await expectRefusal(api.transfer({ withoutRemote: true }), "machine_transfer_active");
    expect(silent.cause).toMatchObject({ fieldErrors: { forceable: "true" } });
    expect(await ownerOf(world)).toEqual({ hostId: CASA, version: 1 });
    expect(await api.transfer({ force: true, withoutRemote: true })).toMatchObject({ state: "here", version: 2 });
  });

  it("V-05j refuses closed work and someone who is not the operator, keeping the owner", async () => {
    const world = await ready();
    const api = machineApi(world);
    await world.setup.authorize(world.setup.readerId);
    await expectRefusal(api.transfer({ withoutRemote: true }, world.setup.readerId), "operator_required");
    await world.setup.database.delete(taskWorktreeChoices);
    await world.setup.database.insert(taskWorktreeChoices).values({ taskId: world.setup.taskId, mode: "worktree", chosenByUserId: world.setup.ownerId, removedAt: new Date(), removedBy: world.setup.ownerId });
    await expectRefusal(api.transfer({ withoutRemote: true }), "work_closed");
    expect(await ownerOf(world)).toEqual({ hostId: CASA, version: 1 });
  });

  it("V-05g refuses a session opened after the preparation and reuses the worktree on the next try", async () => {
    const world = await ready();
    await expectRefusal(machineApi(world, { preparer: preparerThatOpensInCasa(world) }).transfer({ withoutRemote: true }), "machine_transfer_active");
    expect(await ownerOf(world)).toEqual({ hostId: CASA, version: 1 });
    expect(await world.setup.database.select().from(taskTerminalSessions)).toMatchObject([{ status: "running", endReason: null }]);
    await writeFile(join(world.worktree, "kept.txt"), "prepared before\n");
    await world.setup.database.update(taskTerminalSessions).set({ status: "ended" });
    await machineApi(world).transfer({ withoutRemote: true });
    await access(join(world.worktree, "kept.txt"));
    expect(await ownerOf(world)).toEqual({ hostId: NOTEBOOK, version: 2 });
  });
});
