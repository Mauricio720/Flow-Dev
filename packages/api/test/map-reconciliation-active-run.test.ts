import { afterEach, describe, expect, it } from "vitest";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";

afterEach(closeMapCycle);

describe("map reconciliation with an active proposal session", () => {
  it("V-09f decides other targets and refuses the adjusted one, a second adjustment and a retry", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
    await world.adjust("API", "Confira");
    await expect(world.decide("Banco", "accepted")).resolves.toMatchObject({ decision: "accepted" });
    await expect(world.decide("API", "accepted")).rejects.toMatchObject({ code: "operation_active" });
    await expect(world.adjust("API", "De novo")).rejects.toMatchObject({ code: "operation_active" });
    await expect(world.adjust("Worker", "Outro alvo")).rejects.toMatchObject({ code: "operation_active" });
    await expect(world.service.retry({ ...world.scope, codeTree: "tree-a", requestKey: crypto.randomUUID(), actorId: world.setup.ownerId, hostId: "host" })).rejects.toMatchObject({ code: "operation_active" });
    expect(await world.proposal("API")).toMatchObject({ decision: null });
  });
});
