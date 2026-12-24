import { access, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { insertFlowDevSession } from "./session-interaction-support";
import { cleanupTerminalFolders, openInput } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { machineCallers } from "./work-machine-routers-support";
import { expectRefusedBy, ownerRows, unownedWorktreeWork, workRows } from "./work-machine-rows-support";
import { ISSUE_BRANCH, git } from "./worktree-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const FOLDER_CONFLICT = { cause: { reason: "worktree_folder_conflict" } };

async function occupyWorktreeFolder(folder: string) {
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "outra-coisa.txt"), "ocupada\n");
}

describe("claim around the preparation of the folder", () => {
  it("V-01e leaves the work without an owner when preparing the worktree fails, with the original error", async () => {
    const world = await unownedWorktreeWork();
    await occupyWorktreeFolder(world.casaWorktree);
    const casa = await machineCallers(world.setup, CASA);
    await expect(casa.tasks.terminal.open(openInput(world.setup))).rejects.toMatchObject(FOLDER_CONFLICT);
    expect(await ownerRows(world.setup.database)).toEqual([]);
    expect(await world.setup.database.select().from(taskTerminalSessions)).toEqual([]);
  });

  it("V-01f keeps the owner when the same failure happens on work that already has a session", async () => {
    const world = await unownedWorktreeWork();
    await world.claimByCasa();
    await insertFlowDevSession(world.setup, world.decisionId, { hostId: CASA, status: "ended" });
    await occupyWorktreeFolder(world.casaWorktree);
    const casa = await machineCallers(world.setup, CASA);
    await expect(casa.tasks.terminal.open(openInput(world.setup))).rejects.toMatchObject(FOLDER_CONFLICT);
    expect(await ownerRows(world.setup.database)).toEqual([{ hostId: CASA, version: 1 }]);
  });

  it("V-01g refuses another machine before preparing, creating no worktree nor branch", async () => {
    const world = await unownedWorktreeWork();
    await world.claimByCasa();
    const notebook = await machineCallers(world.setup, NOTEBOOK);
    const before = await workRows(world.setup.database);
    await expectRefusedBy("casa", notebook.tasks.terminal.open(openInput(world.setup)));
    expect(git(world.notebook, ["branch", "--list", ISSUE_BRANCH])).toBe("");
    await expect(access(world.worktree)).rejects.toThrow();
    expect(await workRows(world.setup.database)).toEqual(before);
  });
});
