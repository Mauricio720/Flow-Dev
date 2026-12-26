import { and, eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskAutomations, taskMachines } from "../src/infra/database/schema";
import { DrizzleWorkTransferDao } from "../src/infra/database/dao/machines/drizzleWorkTransferDao";
import { seedAutomation } from "./automation-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const TRANSFER_REASON = "O trabalho foi trazido para notebook.";
const SYSTEM_PAUSES = ["caveats", "round_limit", "criteria_blocked", "stage_failed", "usage_limit", "stage_stopped", "plan_waiting", "work_changed"];

async function forceTransfer(world: TransferWorld) {
  await world.plan("running");
  await world.silentFor(300);
  const input = { taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 1, force: true };
  expect(await new DrizzleWorkTransferDao(world.setup.database).transfer(input)).toMatchObject({ kind: "transferred", forced: true });
}

async function stored(world: TransferWorld, id: string) {
  const [row] = await world.setup.database.select().from(taskAutomations).where(eq(taskAutomations.id, id));
  return row!;
}

describe("automation work transfer", () => {
  it("blocks a transfer while the automation is running", async () => {
    const world = await transferWorld();
    await seedAutomation(world.setup, { hostId: CASA, state: "running" });
    const result = await new DrizzleWorkTransferDao(world.setup.database).transfer({ taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 1, force: false });
    expect(result).toMatchObject({ kind: "active", blockers: [{ kind: "automation", label: "Automação em andamento" }] });
  });
  it("moves a paused automation with the work and pauses a forced running transfer", async () => {
    const world = await transferWorld();
    const paused = await seedAutomation(world.setup, { hostId: CASA, state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: world.setup.ownerId });
    const transfer = new DrizzleWorkTransferDao(world.setup.database);
    await transfer.transfer({ taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 1, force: false });
    const [moved] = await world.setup.database.select().from(taskAutomations).where(eq(taskAutomations.id, paused.id));
    expect(moved).toMatchObject({ hostId: NOTEBOOK, state: "paused", pauseCode: "operator" });
    await world.setup.database.update(taskAutomations).set({ hostId: CASA, state: "running", pauseCode: null, pauseReason: null, pausedBy: null }).where(eq(taskAutomations.id, paused.id));
    await world.setup.database.update(taskMachines).set({ hostId: CASA, version: 3 }).where(eq(taskMachines.taskId, world.setup.taskId));
    await world.silentFor(300);
    await transfer.transfer({ taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 3, force: true });
    const [forced] = await world.setup.database.select().from(taskAutomations).where(and(eq(taskAutomations.id, paused.id), eq(taskAutomations.hostId, NOTEBOOK)));
    expect(forced).toMatchObject({ state: "paused", pauseCode: "work_changed", pauseReason: "O trabalho foi trazido para notebook." });
  });
  it.each(SYSTEM_PAUSES)("keeps the %s pause of an automation moved by a forced transfer", async (pauseCode) => {
    const world = await transferWorld();
    const seeded = await seedAutomation(world.setup, { hostId: CASA, state: "paused", pauseCode, pauseReason: "Motivo da pausa" });
    await forceTransfer(world);
    expect(await stored(world, seeded.id)).toMatchObject({ hostId: NOTEBOOK, state: "paused", pauseCode, pauseReason: "Motivo da pausa", pausedBy: null, revision: seeded.revision + 1 });
  });
  it("keeps who paused when a forced transfer moves an operator pause", async () => {
    const world = await transferWorld();
    const seeded = await seedAutomation(world.setup, { hostId: CASA, state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: world.setup.ownerId });
    await forceTransfer(world);
    expect(await stored(world, seeded.id)).toMatchObject({ hostId: NOTEBOOK, pauseCode: "operator", pauseReason: "Pausada por Ana", pausedBy: world.setup.ownerId, revision: seeded.revision + 1 });
  });
  it("pauses a running automation once and leaves the finished ones of the work untouched", async () => {
    const world = await transferWorld();
    const cancelled = await seedAutomation(world.setup, { hostId: CASA, state: "cancelled" });
    const completed = await seedAutomation(world.setup, { hostId: CASA, state: "completed" });
    const running = await seedAutomation(world.setup, { hostId: CASA, state: "running" });
    await forceTransfer(world);
    expect(await stored(world, running.id)).toMatchObject({ hostId: NOTEBOOK, state: "paused", pauseCode: "work_changed", pauseReason: TRANSFER_REASON, pausedBy: null, revision: running.revision + 1 });
    expect(await stored(world, cancelled.id)).toMatchObject({ hostId: CASA, state: "cancelled", pauseCode: null, revision: cancelled.revision });
    expect(await stored(world, completed.id)).toMatchObject({ hostId: CASA, state: "completed", pauseCode: null, revision: completed.revision });
  });
});
