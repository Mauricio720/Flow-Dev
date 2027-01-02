import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities, taskMapLinks } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";

afterEach(closeMapCycle);

const AFTER_REGRESSION = new Date("2026-12-31T00:00:00Z");

async function proposedWorld() {
  const world = await mapCycleWorld();
  await world.tick();
  await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
  return world;
}

describe("map proposal trigger conditions", () => {
  it.each([{ startedAt: AFTER_REGRESSION, finishedAt: AFTER_REGRESSION }, { startedAt: AFTER_REGRESSION, finishedAt: null }])("V-07j does nothing after the pull request until a newer Regression", async (published) => {
    const world = await mapCycleWorld();
    world.state.published = published;
    await world.tick();
    expect(await world.current()).toBeNull();
    expect(world.prompts).toEqual([]);
    world.state.endedAt = new Date("2027-01-01T00:00:00Z");
    await world.tick();
    expect((await world.latest()).run).toMatchObject({ state: "generating" });
    expect(world.prompts).toHaveLength(1);
  });

  it("V-07k proposes only a link added later", async () => {
    const world = await proposedWorld();
    const [entity] = await world.setup.database.insert(mapEntities).values({ mapId: (await world.entity("API")).mapId, type: "queue", name: "Fila" }).returning();
    const [link] = await world.setup.database.insert(taskMapLinks).values({ taskId: world.setup.taskId, mapId: entity!.mapId, entityId: entity!.id, operation: "change", intent: "Ajustar Fila", baseRevision: 3, createdByUserId: world.setup.ownerId, updatedByUserId: world.setup.ownerId }).returning();
    await world.tick();
    expect((await world.latest()).run).toMatchObject({ linkIds: [link!.id] });
  });

  it("V-07k drops the proposal of a removed link and keeps the others on their items", async () => {
    const world = await proposedWorld();
    const first = (await world.setup.database.select().from(taskMapLinks)).sort((left, right) => left.id.localeCompare(right.id))[0]!;
    const before = (await world.latest()).proposals.filter((proposal) => proposal.linkId !== first.id);
    await world.setup.database.delete(taskMapLinks).where(eq(taskMapLinks.id, first.id));
    await world.tick();
    expect((await world.latest()).proposals).toEqual(before);
    expect(world.prompts).toHaveLength(1);
  });

  it("V-07k keeps the decision when the operation or the intent of the link changes", async () => {
    const world = await proposedWorld();
    await world.decide("API", "accepted");
    const before = await world.proposal("API");
    await world.setup.database.update(taskMapLinks).set({ operation: "investigate", intent: "Ajustar outra coisa", version: 2 }).where(eq(taskMapLinks.id, before.linkId));
    await world.tick();
    expect((await world.latest()).proposals.find((proposal) => proposal.linkId === before.linkId)).toEqual(before);
    expect(world.prompts).toHaveLength(1);
  });
});
