import { existsSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapConnections, mapEntities } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld, type Answer } from "./map-cycle-support";

afterEach(closeMapCycle);

const connectTo = (target: string): Answer => (alias, aliasOf) => ({ outcome: "changed", operations: [{ op: "create_connection", ref: "nova", source: alias, target: aliasOf(target), fields: { type: "calls", direction: "forward", protocol: null, evidence: null } }] });

describe("map proposal versions read by the session", () => {
  it("V-07n stores the version of every cited item, ends the session and removes the report", async () => {
    const world = await mapCycleWorld();
    const [api, database] = [await world.entity("API"), await world.entity("Banco")];
    await world.setup.database.update(mapEntities).set({ version: 4 }).where(eq(mapEntities.id, database.id));
    await world.tick();
    world.state.notes.push("Observação solta");
    const path = await world.write({ API: connectTo("Banco"), Worker: "Node" });
    await world.read();
    expect((await world.proposal("API")).itemVersions).toEqual({ [api.id]: 1, [database.id]: 4 });
    expect((await world.proposal("API")).operations).toContainEqual(expect.objectContaining({ op: "create_connection", source: api.id, target: database.id }));
    expect((await world.latest()).reconciliation.notes).toBe("Observação solta");
    expect(world.ended).toEqual(["session"]);
    expect(existsSync(path)).toBe(false);
  });

  it("V-07n leaves without a proposal what the map already refuses", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    const toItself: Answer = (alias) => ({ outcome: "changed", operations: [{ op: "update_entity", target: alias, set: { parentId: alias }, clear: [] }] });
    await world.answer({ API: toItself, Banco: "Postgres", Worker: "Node" });
    expect(await world.proposal("API")).toMatchObject({ outcome: null, decision: null });
    expect(await world.proposal("Banco")).toMatchObject({ outcome: "changed" });
    expect((await world.latest()).run).toMatchObject({ state: "failed", linkIds: [world.linkOf("API").id], reason: "O mapa recusa a mudança proposta para este alvo." });
    expect((await world.latest()).reconciliation.notes).toContain("O mapa recusa a mudança proposta");
  });

  it("V-07n keeps the version the session saw when the item changes during the run", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    const database = await world.entity("Banco");
    await world.setup.database.update(mapEntities).set({ version: 2, responsibility: "Mudou pelo chat" }).where(eq(mapEntities.id, database.id));
    await world.answer({ API: connectTo("Banco"), Banco: null, Worker: "Node" });
    expect((await world.proposal("API")).itemVersions[database.id]).toBe(1);
    expect((await world.latest()).run).toMatchObject({ state: "ready" });
    expect(await world.setup.database.select().from(mapConnections)).toHaveLength(0);
  });
});
