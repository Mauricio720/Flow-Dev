import "./application-map-conflict-concurrent-cases";
import "./application-map-foreign-key-cases";
import "./application-map-conflict-cases";
import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapChatRequests, mapEntities, mapRevisions, projectMaps, users } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapChatDao } from "../src/infra/database/dao/application-map/drizzleMapChatDao";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { applicationMapWorld } from "./application-map-support";

describe("application map conflicts", () => {
  it("V-03a refuses a change whose item version changed before commit", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "conflict", message: "Atualize", levelId: null, selected: null });
    const claim = await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana");
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: claim!.mapId, type: "backend", name: "API" }).returning();
    const reference = { alias: "e1", kind: "entity" as const, id: entity!.id, version: 1 };
    await world.state.database.update(mapEntities).set({ name: "Outra API", version: 2 }).where(eq(mapEntities.id, entity!.id));
    const dao = new DrizzleMapDao(world.state.database);
    await dao.apply({ claim: claim!, choice: { provider: "claude", model: "sonnet", effort: "medium" }, references: [reference], operations: [{ op: "update_entity", target: "e1", set: { name: "Pedido" }, clear: [] }], message: "Atualização aplicada", now: new Date() });
    expect(await world.state.database.select().from(mapEntities)).toMatchObject([{ name: "Outra API", version: 2 }]);
    expect((await world.state.database.select().from(mapChatRequests))[0]?.result).toMatchObject({ applied: [], refused: [{ label: "Outra API", reason: "Outra pessoa mudou este item durante o pedido." }] });
  });

  it("V-03a serializes two real transactions and refuses only the conflicting item", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "seed-race", message: "seed", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    await world.state.database.update(mapChatRequests).set({ state: "cancelled" });
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
    const [bruno] = await world.state.database.insert(users).values({ name: "Bruno", email: "bruno-race@test.invalid" }).returning();
    const chat = new MapChatService(new DrizzleMapChatDao(world.state.database), { requireRead: async () => ({}), requireWrite: async () => ({}) }, () => "host-ana");
    await chat.send({ userId: bruno!.id }, { projectId: world.project.id, requestKey: "bruno-race", message: "Atualize", levelId: null, selected: null });
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "ana-race", message: "Atualize", levelId: null, selected: null });
    const requests = await world.state.database.select().from(mapChatRequests);
    const [brunoRequest] = requests.filter((request) => request.userId === bruno!.id);
    await world.state.database.update(mapChatRequests).set({ hostId: "host-bruno" }).where(eq(mapChatRequests.id, brunoRequest!.id));
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const [anaClaim, brunoClaim] = await Promise.all([claims.claim("host-ana"), claims.claim("host-bruno")]);
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    const references = [{ alias: "e1", kind: "entity" as const, id: entity!.id, version: 1 }];
    const change = (name: string) => ({ kind: "changes" as const, message: name, operations: [{ op: "update_entity" as const, target: "e1", set: { name }, clear: [] }] });
    const results = await Promise.all([service.apply({ claim: anaClaim!, references, choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: change("Ana") }), service.apply({ claim: brunoClaim!, references, choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: change("Bruno") })]);
    expect(results).toEqual(["done", "done"]);
    const [updated] = await world.state.database.select().from(mapEntities);
    expect(["Ana", "Bruno"]).toContain(updated?.name);
    expect(updated?.version).toBe(2);
    expect((await world.state.database.select().from(mapRevisions)).map((row) => row.number)).toEqual([1]);
    expect((await world.state.database.select().from(mapChatRequests)).map((row) => row.result).filter(Boolean)).toEqual(expect.arrayContaining([expect.objectContaining({ refused: [expect.objectContaining({ reason: "Outra pessoa mudou este item durante o pedido." })] })]));
  });
});
