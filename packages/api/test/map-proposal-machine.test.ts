import { afterEach, describe, expect, it } from "vitest";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";

afterEach(closeMapCycle);

describe("map proposal after the work changes machine", () => {
  it("V-07s fails the running adjustment and lets the new machine try again", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
    await world.adjust("API", "Confira");
    await world.tick();
    await world.moveTo("new-host");
    await world.tick();
    expect((await world.latest()).run).toMatchObject({ state: "failed", hostId: "host", reason: "O trabalho mudou de máquina durante a proposta." });
    expect(world.prompts).toHaveLength(2);
    const retried = await world.service.retry({ ...world.scope, codeTree: "tree-a", requestKey: crypto.randomUUID(), actorId: world.setup.ownerId, hostId: "new-host" });
    expect(retried).toMatchObject({ state: "queued", hostId: "new-host", request: "Confira" });
    await world.tick();
    await world.answer({ API: "Rust" });
    expect(await world.proposal("API")).toMatchObject({ decision: null, operations: [expect.objectContaining({ set: expect.objectContaining({ technology: "Rust" }) })] });
  });

  it("V-07s also fails a first proposal with no target proposed yet", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.moveTo("new-host");
    await world.tick();
    expect((await world.latest()).run).toMatchObject({ state: "generating", hostId: "new-host" });
    expect((await world.latest()).proposals).toHaveLength(3);
    expect((await world.latest()).proposals.every((proposal) => proposal.outcome === null)).toBe(true);
  });
});
