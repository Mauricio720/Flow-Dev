import { describe, expect, it } from "vitest";
import { mapChatMessages, mapChatRequests, mapEntities, projectMaps } from "../src/infra/database/schema";
import { NOW, type CaseWorld } from "./application-map-case-support";
import { readingWorld, startReading } from "./project-reading-support";

async function insertEntity(world: CaseWorld, removedAt: Date | null) {
  const [map] = await world.state.database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API", removedAt });
}

describe("project reading request", () => {
  it("CA-01 queues the reading of an empty map as a request of its own kind", async () => {
    const { world } = await readingWorld();
    await expect(startReading(world)).resolves.toMatchObject({ state: "queued", message: "Montar mapa do projeto", context: { kind: "project_reading" } });
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "queued", hostId: "host-ana" }]);
    expect(await world.state.database.select().from(mapChatMessages)).toMatchObject([{ role: "user", content: "Montar mapa do projeto" }]);
  });

  it("CA-01 accepts the reading when every item was removed", async () => {
    const { world } = await readingWorld();
    await insertEntity(world, NOW);
    await expect(startReading(world)).resolves.toMatchObject({ state: "queued" });
  });

  it("CA-01 refuses the reading with an active entity and records nothing", async () => {
    const { world } = await readingWorld();
    await insertEntity(world, null);
    await expect(startReading(world)).rejects.toMatchObject({ code: "CONFLICT", message: "O mapa já tem itens. A leitura do projeto só monta um mapa vazio." });
    expect(await world.state.database.select().from(mapChatRequests)).toEqual([]);
    expect(await world.state.database.select().from(mapChatMessages)).toEqual([]);
  });

  it("CA-05 returns the same request for a repeated key and refuses a second active one", async () => {
    const { world } = await readingWorld();
    const first = await startReading(world);
    expect((await startReading(world)).requestId).toBe(first.requestId);
    await expect(startReading(world, world.ana.userId, "outra")).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
