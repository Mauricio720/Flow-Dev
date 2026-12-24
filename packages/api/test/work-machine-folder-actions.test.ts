import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { expectRefusedBy, workRows } from "./work-machine-rows-support";
import { transferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function notebookFromCasaWork() {
  const world = await transferWorld();
  await world.guide("ready");
  const notebook = await machineCallers(world.setup, NOTEBOOK);
  return { setup: world.setup, publication: world.publication, notebook, scope: scopeOfWork(world.setup), before: await workRows(world.setup.database) };
}

describe("V-02d folder actions from a machine that is not the owner", () => {
  it("V-02d refuses opening the project to test it", async () => {
    const { setup, notebook, scope, before } = await notebookFromCasaWork();
    await expectRefusedBy("casa", notebook.manualTest.open(scope));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02d refuses publishing, including the repetition of a publication of the owner", async () => {
    const { setup, notebook, scope, publication } = await notebookFromCasaWork();
    const { requestKey } = await publication();
    const before = await workRows(setup.database);
    const start = (key: string) => notebook.tasks.publication.start({ ...scope, requestKey: key, baseBranch: "main", choice: { agent: "claude", model: "opus", effort: "max" } });
    await expectRefusedBy("casa", start(crypto.randomUUID()));
    await expectRefusedBy("casa", start(requestKey));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02d refuses choosing and removing the worktree", async () => {
    const { setup, notebook, scope, before } = await notebookFromCasaWork();
    await expectRefusedBy("casa", notebook.tasks.worktree.choose({ ...scope, mode: "worktree" }));
    await expectRefusedBy("casa", notebook.tasks.worktree.remove({ ...scope, requestKey: crypto.randomUUID() }));
    expect(await workRows(setup.database)).toEqual(before);
  });
});
