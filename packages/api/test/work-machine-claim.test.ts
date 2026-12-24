import { afterEach, describe, expect, it, vi } from "vitest";
import { DrizzlePlanRunDao } from "../src/infra/database/dao/plans/drizzlePlanRunDao";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { taskSessionPlans, taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, openInput } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { machineCallers } from "./work-machine-routers-support";
import { ownerRows, unownedWorktreeWork } from "./work-machine-rows-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

const STARTED_WORK: Array<[string, (world: TransferWorld) => Promise<unknown>]> = [
  ["session", (world) => world.session({ status: "ended" })],
  ["plan", (world) => world.plan("paused")],
  ["cycle", (world) => world.cycle({ state: "approved" })],
  ["publication", (world) => world.publication()],
  ["guide", (world) => world.guide("queued")],
];

describe("work machine claim", () => {
  it("I-3 logs a plan claim once and only after each transaction commits", async () => {
    const world = await unownedWorktreeWork();
    const [plan] = await world.setup.database.insert(taskSessionPlans).values({ taskId: world.setup.taskId, tasksFolder: "docs/specs/login", manifestVersion: 1, updatedBy: world.setup.ownerId }).returning();
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const runs = new DrizzlePlanRunDao(world.setup.database);
    const input = { planId: plan!.id, hostId: CASA, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID() };
    const created = await runs.create(input);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("[work_machine.claimed]", expect.stringContaining(world.setup.taskId));
    await runs.restart({ runId: created.id, revision: created.revision, hostId: CASA, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID() });
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("V-01a makes the machine that opens the first session the owner", async () => {
    const world = await unownedWorktreeWork();
    const casa = await machineCallers(world.setup, CASA);
    await casa.tasks.terminal.open(openInput(world.setup));
    expect(await ownerRows(world.setup.database)).toEqual([{ hostId: CASA, version: 1 }]);
    expect(await world.setup.database.select().from(taskTerminalSessions)).toMatchObject([{ hostId: CASA }]);
  });

  it.each(STARTED_WORK)("V-01c keeps the owner when there is a %s", async (_kind, start) => {
    const world = await transferWorld();
    await start(world);
    const machines = new DrizzleWorkMachineDao(world.setup.database);
    await expect(machines.releaseUnused({ taskId: world.setup.taskId, hostId: CASA })).resolves.toBe(false);
    expect(await ownerRows(world.setup.database)).toEqual([{ hostId: CASA, version: 1 }]);
  });

  it("V-01d does not let another machine release the claim of the owner", async () => {
    const { setup } = await transferWorld();
    const machines = new DrizzleWorkMachineDao(setup.database);
    await expect(machines.releaseUnused({ taskId: setup.taskId, hostId: NOTEBOOK })).resolves.toBe(false);
    expect(await ownerRows(setup.database)).toEqual([{ hostId: CASA, version: 1 }]);
  });

  it("claims once, refuses another machine and releases only an unused claim", async () => {
    const { setup } = await transferWorld();
    const { taskId, ownerId: actorId } = setup;
    const machines = new DrizzleWorkMachineDao(setup.database);
    await expect(machines.claim({ taskId, hostId: CASA, actorId })).resolves.toEqual({ claimed: false });
    await expect(machines.claim({ taskId, hostId: NOTEBOOK, actorId })).rejects.toMatchObject({ reason: "work_on_other_machine", fieldErrors: { machine: "casa" } });
    await expect(machines.releaseUnused({ taskId, hostId: CASA })).resolves.toBe(true);
    await expect(machines.claim({ taskId, hostId: NOTEBOOK, actorId })).resolves.toEqual({ claimed: true });
  });
});
