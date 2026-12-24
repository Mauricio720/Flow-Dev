import { afterEach, describe, expect, it } from "vitest";
import { taskMachines, taskOperations, taskWorktreeChoices } from "../src/infra/database/schema";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { approvedWork, cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("V-02h work without an owner", () => {
  it("V-02h accepts planning from any machine and keeps the work without an owner", async () => {
    const setup = await publishedTask();
    const notebook = await machineCallers(setup, NOTEBOOK);
    await notebook.tasks.planning.start({ ...scopeOfWork(setup), requestKey: crypto.randomUUID(), expectedVersion: 7 });
    expect(await setup.database.select().from(taskOperations)).toContainEqual(expect.objectContaining({ kind: "plan", state: "queued" }));
    expect(await setup.database.select().from(taskMachines)).toEqual([]);
  });

  it("V-02h accepts choosing the worktree from any machine and keeps the work without an owner", async () => {
    const setup = await approvedWork();
    const notebook = await machineCallers(setup, NOTEBOOK);
    await notebook.tasks.worktree.choose({ ...scopeOfWork(setup), mode: "worktree" });
    expect(await setup.database.select().from(taskWorktreeChoices)).toMatchObject([{ mode: "worktree" }]);
    expect(await setup.database.select().from(taskMachines)).toEqual([]);
  });
});
