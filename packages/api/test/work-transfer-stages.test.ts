import { afterEach, describe, expect, it } from "vitest";
import { taskManualTestGuides, taskPublications, taskReviewCycles, taskSessionPlanRuns } from "../src/infra/database/schema";
import { DrizzleWorkTransferDao } from "../src/infra/database/dao/machines/drizzleWorkTransferDao";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const REASON = "O trabalho foi trazido para notebook.";
const OFFLINE_SECONDS = 300;
const OLDER = new Date("2026-11-01T10:00:00Z");

async function forceTransfer(world: TransferWorld) {
  await world.silentFor(OFFLINE_SECONDS);
  const input = { taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 1, force: true };
  return new DrizzleWorkTransferDao(world.setup.database).transfer(input);
}

async function stagesOf(world: TransferWorld) {
  const { database } = world.setup;
  const [run] = await database.select().from(taskSessionPlanRuns);
  const cycles = await database.select().from(taskReviewCycles).orderBy(taskReviewCycles.startedAt);
  const publications = await database.select().from(taskPublications).orderBy(taskPublications.startedAt);
  const [guide] = await database.select().from(taskManualTestGuides);
  return { run: run!, cycles, publications, guide: guide! };
}

describe("a forced transfer with processes running", () => {
  it("V-06d stops each process in a state that can be resumed, with the reason and the new owner", async () => {
    const world = await transferWorld();
    await world.plan("running");
    await world.cycle({ state: "reviewing", pendingAction: "stop" });
    await world.publication();
    await world.guide("generating");
    expect(await forceTransfer(world)).toMatchObject({ kind: "transferred", forced: true });
    const { run, cycles, publications, guide } = await stagesOf(world);
    expect(run).toMatchObject({ state: "paused", pauseReason: REASON, pausedBy: world.setup.ownerId, hostId: NOTEBOOK });
    expect(cycles[0]).toMatchObject({ state: "failed", failure: REASON, pendingAction: null, hostId: NOTEBOOK });
    expect(publications[0]).toMatchObject({ state: "blocked", reason: REASON, hostId: NOTEBOOK });
    expect(guide).toMatchObject({ state: "failed", reason: REASON, hostId: CASA });
    for (const record of [run, cycles[0]!, publications[0]!, guide]) expect(record.revision).toBeGreaterThan(1);
  });

  it("V-06d hands over only the latest cycle of each kind and the latest publication", async () => {
    const world = await transferWorld();
    await world.cycle({ state: "stopped", startedAt: OLDER });
    await world.cycle({ state: "approved" });
    await world.cycle({ state: "failed", kind: "qa", startedAt: OLDER });
    await world.publication({ state: "blocked", startedAt: OLDER });
    await world.publication({ state: "opened" });
    await forceTransfer(world);
    const { cycles, publications } = await stagesOf(world);
    expect(cycles.map((cycle) => [cycle.kind, cycle.state, cycle.hostId])).toEqual(expect.arrayContaining([["review", "stopped", CASA], ["review", "approved", NOTEBOOK], ["qa", "failed", NOTEBOOK]]));
    expect(publications.map((publication) => [publication.state, publication.hostId])).toEqual([["blocked", CASA], ["opened", NOTEBOOK]]);
  });
});
