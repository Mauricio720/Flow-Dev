import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapConnections, mapEntities, taskMapLinks, taskMapProposals } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";
import { remove, removalWorld } from "./map-reconciliation-removal-support";

afterEach(closeMapCycle);

describe("map reconciliation removal confirmation", () => {
  it.each(["removed", "changed"] as const)("requires the confirmed list when a %s proposal removes an entity", async (outcome) => {
    const world = await removalWorld(outcome);
    const found = await world.proposal("Cache");
    const decision = { ...world.scope, codeTree: "tree-a", linkId: found.linkId, version: found.version, decision: "accepted" as const, actorId: world.setup.ownerId };
    await expect(world.service.decide(decision)).rejects.toMatchObject({ code: "map_decision_conflict" });
    await expect(world.service.decide({ ...decision, listHash: "outra" })).rejects.toMatchObject({ code: "map_decision_conflict" });
    await expect(world.decide("Cache", "accepted")).resolves.toMatchObject({ decision: "accepted", removal: expect.objectContaining({ listHash: expect.any(String) }) });
  });

  it("does not remove an accepted entity without a confirmed list", async () => {
    const world = await removalWorld("changed");
    await world.decide("Banco", "accepted");
    await world.setup.database.update(taskMapProposals).set({ decision: "accepted" }).where(eq(taskMapProposals.linkId, world.linkOf("Cache").id));
    await expect(world.conclude()).rejects.toMatchObject({ code: "map_proposal_outdated", linkIds: [world.linkOf("Cache").id] });
    expect((await world.entity("Cache")).removedAt).toBeNull();
  });

  it.each(["removed", "changed"] as const)("V-09n treats a new connection after the confirmation of a %s proposal as outdated", async (outcome) => {
    const world = await removalWorld(outcome);
    await world.decide("Banco", "accepted");
    await world.decide("Cache", "accepted");
    const [cache, api] = [await world.entity("Cache"), await world.entity("API")];
    await world.setup.database.insert(mapConnections).values({ mapId: cache.mapId, sourceId: api.id, targetId: cache.id, type: "reads" });
    await expect(world.conclude()).rejects.toMatchObject({ code: "map_proposal_outdated", linkIds: [world.linkOf("Cache").id] });
    expect((await world.entity("Cache")).removedAt).toBeNull();
    expect((await world.proposal("Cache")).decision).toBeNull();
    expect((await world.proposal("API")).decision).toBe("accepted");
    expect((await world.latest()).run).toMatchObject({ state: "queued", linkIds: [world.linkOf("Cache").id] });
    expect(await world.revisions()).toHaveLength(0);
  });

  it("V-09p removes once each an entity and the item inside it, under simultaneous conclusions", async () => {
    const world = await removalWorld("removed", { banco: remove("removed"), prepare: async (current) => {
      const cache = await current.entity("Cache");
      await current.setup.database.update(mapEntities).set({ parentId: cache.id }).where(eq(mapEntities.name, "Banco"));
    } });
    await world.decide("Cache", "accepted");
    await world.decide("Banco", "accepted");
    const [first, second] = await Promise.all([world.conclude(), world.conclude()]);
    expect([first.alreadyConcluded, second.alreadyConcluded].sort()).toEqual([false, true]);
    expect(second).toMatchObject({ revisionFrom: first.revisionFrom, revisionTo: first.revisionTo, applied: first.applied, removed: 2 });
    const removed = (await world.revisions()).filter((revision) => revision.action === "removed").map((revision) => revision.itemId);
    expect(removed.sort()).toEqual([(await world.entity("Cache")).id, (await world.entity("Banco")).id].sort());
    expect(await world.revisions()).toHaveLength(first.applied);
  });

  it("removes a linked connection reported as changed, after the confirmation", async () => {
    const world = await mapCycleWorld();
    const [api, banco] = [await world.entity("API"), await world.entity("Banco")];
    const [connection] = await world.setup.database.insert(mapConnections).values({ mapId: api.mapId, sourceId: api.id, targetId: banco.id, type: "reads" }).returning();
    await world.setup.database.update(taskMapLinks).set({ entityId: null, connectionId: connection!.id }).where(eq(taskMapLinks.id, world.linkOf("Worker").id));
    await world.tick();
    await world.answer({ API: "Go", Banco: "Postgres", Worker: remove("changed") });
    const found = await world.proposal("Worker");
    expect(found).toMatchObject({ outcome: "removed", operations: [{ op: "remove", target: connection!.id }] });
    await expect(world.service.decide({ ...world.scope, codeTree: "tree-a", linkId: found.linkId, version: found.version, decision: "accepted", actorId: world.setup.ownerId })).rejects.toMatchObject({ code: "map_decision_conflict" });
    for (const name of ["API", "Banco", "Worker"]) await world.decide(name, "accepted");
    await world.conclude();
    const [stored] = await world.setup.database.select().from(mapConnections).where(eq(mapConnections.id, connection!.id));
    expect(stored!.removedAt).not.toBeNull();
    expect((await world.entity("API")).removedAt).toBeNull();
  });
});

