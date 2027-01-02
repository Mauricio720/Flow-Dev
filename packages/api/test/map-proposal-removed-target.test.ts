import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapConnections, mapEntities, taskMapLinks } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";

afterEach(closeMapCycle);

type World = Awaited<ReturnType<typeof mapCycleWorld>>;
const REMOVED = { outcome: "unchanged", decision: "unchanged", decisionReason: "Removido do mapa", operations: [] };

async function removeEntity(world: World, name: string) {
  const entity = await world.entity(name);
  await world.setup.database.update(mapEntities).set({ removedAt: new Date(), version: entity.version + 1 }).where(eq(mapEntities.id, entity.id));
}

describe("map proposal for a removed target", () => {
  it("V-07l leaves it out of the request, already decided", async () => {
    const world = await mapCycleWorld();
    await removeEntity(world, "Banco");
    await world.tick();
    expect((await world.latest()).run!.linkIds).not.toContain(world.linkOf("Banco").id);
    expect(world.dataFiles[0]!.split("## Alvos (dados)")[1]!.split("## Índice")[0]).not.toContain("Banco");
    expect(await world.proposal("Banco")).toMatchObject(REMOVED);
    await world.answer({ API: "Go", Worker: "Node" });
    await world.decide("API", "accepted");
    await world.decide("Worker", "accepted");
    await expect(world.conclude()).resolves.toMatchObject({ applied: 2, decisions: { accepted: 2, unchanged: 1 } });
  });

  it("V-07l concludes without a session when every target left the map", async () => {
    const world = await mapCycleWorld();
    for (const name of ["API", "Banco", "Worker"]) await removeEntity(world, name);
    await world.tick();
    await world.tick();
    const record = await world.latest();
    expect(world.prompts).toEqual([]);
    expect(record.run).toBeNull();
    expect(record.reconciliation).toMatchObject({ state: "concluded", version: 2, revisionFrom: 3, revisionTo: 3 });
    expect(await world.revisions()).toHaveLength(0);
    expect(await world.situation()).toEqual({ state: "settled", pendingTargets: 0 });
  });

  it("V-07l marks a target removed after its proposal instead of asking the agent again", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
    for (const name of ["API", "Banco", "Worker"]) await world.decide(name, "accepted");
    await removeEntity(world, "Banco");
    await expect(world.conclude()).rejects.toMatchObject({ code: "map_proposal_outdated", linkIds: [world.linkOf("Banco").id] });
    await world.tick();
    expect(world.prompts).toHaveLength(1);
    expect((await world.latest()).run).toMatchObject({ state: "ready" });
    expect(await world.proposal("Banco")).toMatchObject(REMOVED);
    await expect(world.conclude()).resolves.toMatchObject({ applied: 2 });
  });

  it("V-07l treats a removed connection target the same way", async () => {
    const world = await mapCycleWorld();
    const [api, database] = [await world.entity("API"), await world.entity("Banco")];
    const [connection] = await world.setup.database.insert(mapConnections).values({ mapId: api.mapId, sourceId: api.id, targetId: database.id, type: "calls", removedAt: new Date() }).returning();
    await world.setup.database.update(taskMapLinks).set({ entityId: null, connectionId: connection!.id }).where(eq(taskMapLinks.id, world.linkOf("Worker").id));
    await world.tick();
    expect((await world.latest()).run!.linkIds).toHaveLength(2);
    expect(await world.proposal("Worker")).toMatchObject(REMOVED);
  });
});
