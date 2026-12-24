import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, openInput } from "./terminal-support";
import { CASA } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { expectRefusedBy, workRows } from "./work-machine-rows-support";
import { configureNotebook, machineApi, twoMachines } from "./work-transfer-machines-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("V-02i the page of the previous owner", () => {
  it("V-02i refuses the next action with the new owner and reads the work as another machine", async () => {
    const world = await twoMachines();
    await configureNotebook(world);
    const casa = await machineCallers(world.setup, CASA);
    const scope = scopeOfWork(world.setup);
    expect((await casa.work.byTask(scope)).machine).toMatchObject({ state: "here", name: "casa" });
    await machineApi(world).transfer({ withoutRemote: true });
    const before = await workRows(world.setup.database);
    await expectRefusedBy("notebook", casa.tasks.terminal.open(openInput(world.setup)));
    expect(await workRows(world.setup.database)).toEqual(before);
    expect((await casa.work.byTask(scope)).machine).toEqual({ state: "other", name: "notebook", version: 2, transferable: true });
  });
});
