import { expect } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities } from "../src/infra/database/schema";
import { mapCycleWorld, type Answer } from "./map-cycle-support";

type World = Awaited<ReturnType<typeof mapCycleWorld>>;
const NAMES = ["API", "Banco", "Worker"];

export async function accepted(answers: Record<string, Answer>, prepare: (world: World) => Promise<void> = async () => {}) {
  const world = await mapCycleWorld();
  await prepare(world);
  await world.tick();
  await world.answer(answers);
  for (const name of NAMES) await world.decide(name, "accepted");
  return world;
}

export async function change(world: World, name: string, set: Partial<typeof mapEntities.$inferInsert>) {
  const entity = await world.entity(name);
  await world.setup.database.update(mapEntities).set({ ...set, version: entity.version + 1 }).where(eq(mapEntities.id, entity.id));
}

export async function expectOnlyOutdated(world: World, name: string) {
  const revision = await world.revision();
  await expect(world.conclude()).rejects.toMatchObject({ code: "map_proposal_outdated", linkIds: [world.linkOf(name).id] });
  for (const other of NAMES) expect((await world.proposal(other)).decision).toBe(other === name ? null : "accepted");
  expect((await world.latest()).run).toMatchObject({ state: "queued", linkIds: [world.linkOf(name).id] });
  expect(await world.revision()).toBe(revision);
  expect(await world.revisions()).toHaveLength(0);
}
