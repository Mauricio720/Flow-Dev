import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapConnections, mapEntities, taskMapLinks } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld, type Answer } from "./map-cycle-support";

afterEach(closeMapCycle);

type World = Awaited<ReturnType<typeof mapCycleWorld>>;
const toBanco: Answer = (alias, aliasOf) => ({ outcome: "changed", operations: [{ op: "create_connection", ref: "nova", source: alias, target: aliasOf("Banco"), fields: { type: "writes", direction: "forward", protocol: null, evidence: null } }] });

async function addFirstByName(world: World) {
  await world.setup.database.insert(mapEntities).values({ mapId: (await world.entity("API")).mapId, type: "worker", name: "AAA" });
}

async function acceptAndConclude(world: World, names: string[]) {
  for (const name of names) await world.decide(name, "accepted");
  await world.conclude();
  const [connection] = await world.setup.database.select().from(mapConnections);
  expect(connection).toMatchObject({ sourceId: (await world.entity("API")).id, targetId: (await world.entity("Banco")).id });
}

describe("map reconciliation item references", () => {
  it("keeps the proposed item when an entity with an earlier name appears before concluding", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.answer({ API: toBanco, Banco: null, Worker: null });
    await addFirstByName(world);
    await acceptAndConclude(world, ["API", "Banco", "Worker"]);
  });

  it("keeps each proposal on its item when the first link is removed", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
    const first = (await world.setup.database.select().from(taskMapLinks)).sort((left, right) => left.id.localeCompare(right.id))[0]!;
    const kept = ["API", "Banco", "Worker"].filter((name) => world.linkOf(name).id !== first.id);
    await world.setup.database.delete(taskMapLinks).where(eq(taskMapLinks.id, first.id));
    for (const name of kept) await world.decide(name, "accepted");
    await world.conclude();
    const technology = { API: "Go", Banco: "Postgres", Worker: "Node" };
    for (const name of Object.keys(technology) as (keyof typeof technology)[]) expect((await world.entity(name)).technology).toBe(kept.includes(name) ? technology[name] : null);
  });

  it("reads the report with the aliases sent when an entity appears during the session", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.write({ API: toBanco, Banco: null, Worker: null });
    await addFirstByName(world);
    await world.read();
    await acceptAndConclude(world, ["API", "Banco", "Worker"]);
  });

  it("refuses to read a report without the aliases that were sent", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.write({ API: "Go" });
    const [run] = await world.dao.listActiveByHost("host");
    const { MapProposalReadContextLoader } = await import("../src/infra/map-reconciliation/mapProposalReadContextLoader");
    await expect(new MapProposalReadContextLoader(world.setup.database).load({ run: { ...run!, itemReferences: [] }, folder: world.folder, report: { targets: [], notes: [] } })).resolves.toBeNull();
  });
});
