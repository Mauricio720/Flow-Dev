import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities } from "../src/infra/database/schema";
import { HOLLOW_REMOVAL_REASON } from "../src/application/services/map-reconciliation/proposalScope";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";

afterEach(closeMapCycle);

const SAME = { API: "Go", Banco: "Postgres", Worker: "Node" };

async function decidedProposals() {
  const world = await mapCycleWorld();
  await world.tick();
  world.state.notes.push("Arquivo novo fora do alvo");
  await world.answer(SAME);
  await world.decide("API", "rejected", "Manter como está");
  await world.decide("Banco", "accepted");
  await world.decide("Worker", "rejected", "Ainda não");
  return world;
}

describe("map proposal of a single target", () => {
  it("V-07o changes only the adjusted proposal, without a decision, even with equal values", async () => {
    const world = await decidedProposals();
    const [banco, worker, api] = [await world.proposal("Banco"), await world.proposal("Worker"), await world.proposal("API")];
    await world.adjust("API", "Confira a tecnologia");
    await world.tick();
    world.state.notes.splice(0, 1, "Segunda observação");
    await world.answer({ API: "Go" });
    expect(await world.proposal("API")).toMatchObject({ decision: null, decisionReason: null, decidedBy: null, operations: api.operations, version: api.version + 1 });
    expect(await world.proposal("Banco")).toEqual(banco);
    expect(await world.proposal("Worker")).toEqual(worker);
    expect((await world.latest()).reconciliation.notes.split("\n")).toEqual(["Arquivo novo fora do alvo", "Segunda observação"]);
  });

  it("V-07o does not repeat an observation reported again", async () => {
    const world = await decidedProposals();
    await world.adjust("API", "Confira a tecnologia");
    await world.tick();
    await world.answer({ API: "Rust" });
    expect((await world.latest()).reconciliation.notes).toBe("Arquivo novo fora do alvo");
    expect(await world.proposal("API")).toMatchObject({ decision: null });
  });
});

describe("map proposal of a removal without the remove operation", () => {
  it("fails the attempt, leaves the target without a proposal and keeps the map", async () => {
    const world = await mapCycleWorld();
    await world.setup.database.update(mapEntities).set({ state: "identified" }).where(eq(mapEntities.name, "API"));
    await world.tick();
    const [revision, api] = [await world.revision(), await world.entity("API")];
    await world.answer({ ...SAME, API: () => ({ outcome: "removed", operations: [] }) });
    expect((await world.current())!.run).toMatchObject({ state: "failed", reason: HOLLOW_REMOVAL_REASON, linkIds: [world.linkOf("API").id] });
    expect(await world.proposal("API")).toMatchObject({ outcome: null, decision: null });
    expect(await world.proposal("Banco")).toMatchObject({ outcome: "changed" });
    await expect(world.decide("API", "unchanged", "Continua no código")).resolves.toMatchObject({ decision: "unchanged" });
    expect([await world.entity("API"), await world.revision()]).toEqual([api, revision]);
  });
});
