import "./application-map-removal-cases";
import "./application-map-removal-confirm-cases";
import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { removalSet } from "../src/application/application-map/removalSet";
import { applicationMapWorld } from "./application-map-support";
import "./application-map-confirm-missing-cases";

describe("application map removal", () => {
  it("V-04a proposes an entity removal without changing the map", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "propose-removal", message: "Remova API", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
    const claim = await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana");
    const changes = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await changes.apply({ claim: claim!, references: [{ alias: "e1", kind: "entity", id: entity!.id, version: 1 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Proponho remover API.", operations: [{ op: "remove", target: "e1" }] } });
    expect((await world.state.database.select().from(mapEntities))[0]?.removedAt).toBeNull();
    expect((await world.state.database.select().from(mapChatRequests))[0]?.removalState).toBe("pending");
    expect((await world.state.database.select().from(mapChatRequests))[0]?.removal).toMatchObject({ entityId: entity!.id, items: [{ id: entity!.id }] });
  });

  it("V-04b confirms the displayed list and writes one removal revision per item", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "remove", message: "Remova backend", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [parent] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "Backend" }).returning();
    const [child] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, parentId: parent!.id, type: "worker", name: "Worker" }).returning();
    const [request] = await world.state.database.select().from(mapChatRequests);
    await world.state.database.update(mapChatRequests).set({ removal: { entityId: parent!.id }, removalState: "pending" }).where(eq(mapChatRequests.id, request!.id));
    const dao = new DrizzleMapDao(world.state.database);
    const removal = removalSet((await dao.snapshot(world.project.id))!, [parent!.id]);
    expect(removal.items.map((item) => item.id).sort()).toEqual([parent!.id, child!.id].sort());
    await expect(dao.confirmRemoval({ actorId: world.state.member.id, projectId: world.project.id, requestId: request!.id, listHash: removal.listHash, now: new Date("2026-12-30T12:00:00.000Z") })).resolves.toEqual({ changed: false, revisions: [1, 2] });
    expect(await world.state.database.select().from(mapEntities).where(and(eq(mapEntities.mapId, map!.id), eq(mapEntities.removedAt, new Date("2026-12-30T12:00:00.000Z"))))).toHaveLength(2);
    const revisions = await world.state.database.select().from(mapRevisions);
    expect(revisions.map(({ action }) => action)).toEqual(["removed", "removed"]);
    expect(revisions.map(({ before, after }) => [(before as { name: string }).name, (after as { name: string; removedAt: string }).name, (after as { removedAt: string }).removedAt])).toEqual(expect.arrayContaining([["Backend", "Backend", "2026-12-30T12:00:00.000Z"], ["Worker", "Worker", "2026-12-30T12:00:00.000Z"]]));
  });
  it("V-04a omits a connection removed in the same request and confirms on the first attempt", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "remove-edge", message: "Remova", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
    const entities = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, type: "backend", name: "Alfa" }, { mapId: claim.mapId, type: "backend", name: "Beta" }]).returning();
    const [edge] = await world.state.database.insert(mapConnections).values({ mapId: claim.mapId, sourceId: entities[0]!.id, targetId: entities[1]!.id, type: "calls", direction: "forward" }).returning();
    const dao = new DrizzleMapDao(world.state.database);
    const service = new MapChangeService(dao, { requireWrite: async () => ({}) });
    const references = [{ alias: "e1", kind: "entity" as const, id: entities[0]!.id, version: 1 }, { alias: "c1", kind: "connection" as const, id: edge!.id, version: 1 }];
    await service.apply({ claim, references, choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "remove", target: "c1" }, { op: "remove", target: "e1" }] } });
    const [request] = await world.state.database.select().from(mapChatRequests);
    const removal = request!.removal as { items: { id: string }[]; listHash: string };
    expect(removal.items.map((item) => item.id)).toEqual([entities[0]!.id]);
    expect(await dao.confirmRemoval({ actorId: world.ana.userId, projectId: world.project.id, requestId: claim.requestId, listHash: removal.listHash, now: new Date() })).toEqual({ changed: false, revisions: [2] });
  });

  it("M-2 writes one revision and result for a connection requested twice", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "repeat-edge", message: "Remova", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
    const entities = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, type: "backend", name: "Origem" }, { mapId: claim.mapId, type: "backend", name: "Destino" }]).returning();
    const [edge] = await world.state.database.insert(mapConnections).values({ mapId: claim.mapId, sourceId: entities[0]!.id, targetId: entities[1]!.id, type: "calls", direction: "forward" }).returning();
    const changes = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await changes.apply({ claim, references: [{ alias: "c1", kind: "connection", id: edge!.id, version: 1 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "remove", target: "c1" }, { op: "remove", target: "c1" }] } });
    expect(await world.state.database.select().from(mapRevisions)).toMatchObject([{ itemId: edge!.id, action: "removed", number: 1 }]);
    expect((await world.state.database.select().from(mapChatRequests))[0]?.result).toMatchObject({ applied: [{ itemId: edge!.id }], refused: [] });
    expect((await world.state.database.select().from(mapConnections))[0]).toMatchObject({ version: 2, removedAt: expect.any(Date) });
  });

});
