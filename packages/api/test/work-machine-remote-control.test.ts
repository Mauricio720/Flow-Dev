import { afterEach, describe, expect, it } from "vitest";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { sessionRowOf } from "./session-interaction-support";
import { brokerWorld, cycle, scopeOf } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { machineCallers } from "./work-machine-routers-support";
import { ownerRows } from "./work-machine-rows-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("V-03b controlling from another machine a session of the owner", () => {
  it("V-03b records interrupt and end, which the worker of the owner carries out, and refuses another person", async () => {
    const world = await brokerWorld([{ kind: "wait_message" }]);
    const id = await world.open();
    await cycle(world);
    const { setup } = world;
    expect(await ownerRows(setup.database)).toEqual([{ hostId: machineIdentity(), version: 1 }]);
    await setup.authorize(setup.readerId);
    const reader = await machineCallers(setup, NOTEBOOK, setup.readerId);
    await expect(reader.tasks.session.interrupt(scopeOf(world, id))).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(reader.tasks.session.end(scopeOf(world, id))).rejects.toMatchObject({ code: "FORBIDDEN" });
    const notebook = await machineCallers(setup, NOTEBOOK);
    await notebook.tasks.session.interrupt(scopeOf(world, id));
    expect(await sessionRowOf(setup, id)).toMatchObject({ interruptRequestedAt: expect.any(Date) });
    await cycle(world);
    expect(await sessionRowOf(setup, id)).toMatchObject({ interruptRequestedAt: null });
    await notebook.tasks.session.end(scopeOf(world, id));
    expect(await sessionRowOf(setup, id)).toMatchObject({ endRequestedAt: expect.any(Date) });
    await cycle(world);
    expect(await sessionRowOf(setup, id)).toMatchObject({ status: "ended", endRequestedAt: null });
    expect(world.runtime.runnerOf(id).closed).toBe(true);
  });
});
