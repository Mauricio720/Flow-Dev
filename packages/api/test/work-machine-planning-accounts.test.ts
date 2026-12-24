import { afterEach, describe, expect, it, vi } from "vitest";
import { taskMachines } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { approvedWork, cleanupTerminalFolders } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { expectRefusedBy, workRows } from "./work-machine-rows-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

async function notebookFromCasaWork() {
  const setup = await approvedWork();
  await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: CASA, assignedBy: setup.ownerId });
  const notebook = await machineCallers(setup, NOTEBOOK);
  return { setup, notebook, before: await workRows(setup.database) };
}

describe("V-02e planning and accounts from a machine that is not the owner", () => {
  it("V-02e refuses starting, retrying, replanning, choosing the route and approving", async () => {
    const { setup, notebook, before } = await notebookFromCasaWork();
    const planning = notebook.tasks.planning;
    const command = () => ({ ...scopeOfWork(setup), requestKey: crypto.randomUUID(), expectedVersion: 7 });
    const review = () => ({ ...command(), decisionId: crypto.randomUUID(), expectedDecisionVersion: 1 });
    await expectRefusedBy("casa", planning.start(command()));
    await expectRefusedBy("casa", planning.retry({ ...command(), failedOperationId: crypto.randomUUID() }));
    await expectRefusedBy("casa", planning.replan(command()));
    await expectRefusedBy("casa", planning.selectRoute({ ...review(), selectedRoute: "prd" }));
    await expectRefusedBy("casa", planning.approve({ ...review(), reviewedRoute: "tech_spec" }));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02e refuses choosing the account and turning on the automatic switch, and still reads the choices", async () => {
    const { setup, notebook, before } = await notebookFromCasaWork();
    const { taskId } = setup;
    await expectRefusedBy("casa", notebook.accounts.set({ taskId, provider: "codex", accountId: null, version: 0 }));
    await expectRefusedBy("casa", notebook.accounts.setFailover({ taskId, enabled: true, version: 0 }));
    expect(await workRows(setup.database)).toEqual(before);
    await expect(notebook.accounts.get({ taskId })).resolves.toMatchObject({ choices: expect.any(Array) });
  });

  it("M-1 reads failover without logging a refusal, while a write logs its action", async () => {
    const { setup, notebook } = await notebookFromCasaWork();
    const refused = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expect(notebook.accounts.getFailover({ taskId: setup.taskId })).resolves.toMatchObject({ canEdit: false });
    expect(refused).not.toHaveBeenCalled();
    await expectRefusedBy("casa", notebook.accounts.setFailover({ taskId: setup.taskId, enabled: true, version: 0 }));
    expect(refused).toHaveBeenCalledWith("[work_machine.refused]", expect.stringContaining("account_failover.set"));
  });
});
