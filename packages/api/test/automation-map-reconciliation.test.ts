import { afterEach, describe, expect, it } from "vitest";
import { taskPublications } from "../src/infra/database/schema";
import { publishingAutomationWorld } from "./automation-publication-support";
import { historyOf, pauseNotices } from "./automation-engine-support";
import { linkTwoTargets, proposeTargets } from "./map-publication-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function linkedWorld() {
  const world = await publishingAutomationWorld();
  const links = await linkTwoTargets(world.setup);
  const publications = () => world.setup.database.select().from(taskPublications);
  return { ...world, links, publications };
}

describe("automation step waiting for the map", () => {
  it("V-11f pauses once with pending targets and publishes once after the conclusion", async () => {
    const world = await linkedWorld();
    const map = await proposeTargets(world.setup, world.links.map((link) => link.id));
    await world.step.run();
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "paused", stage: "publication", pauseCode: "map_pending", pauseReason: "Falta reconciliar o mapa: 2 alvos sem decisão" });
    expect(await pauseNotices(world)).toHaveLength(1);
    expect(await world.publications()).toHaveLength(0);
    await map.conclude();
    await world.step.run();
    await world.step.run();
    await world.step.run();
    expect((await world.automation()).state).toBe("running");
    expect(await world.publications()).toHaveLength(1);
  });

  it("V-11g does not pause before the proposal exists", async () => {
    const world = await linkedWorld();
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "running", pauseCode: null });
    expect(await historyOf(world)).toEqual([]);
    await proposeTargets(world.setup, world.links.map((link) => link.id));
    await world.step.run();
    expect(await world.automation()).toMatchObject({ state: "paused", pauseCode: "map_pending" });
    expect(await world.publications()).toHaveLength(0);
  });
});
