import "./application-map-placement-restore-cases";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { applicationMapWorld } from "./application-map-support";

describe("application map restore", () => {
  it("V-04f restores the full removal group with stable IDs and new revisions", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "restore", message: "Traga de volta", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const removedAt = new Date("2026-12-29T12:00:00.000Z");
    const [parent] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "Backend", version: 2, removedAt }).returning();
    const [child] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, parentId: parent!.id, type: "worker", name: "Worker", version: 2, removedAt }).returning();
    const claim = await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana");
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await expect(service.apply({ claim: claim!, references: [{ alias: "e1", kind: "entity", id: parent!.id, version: 2 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Backend voltou.", operations: [{ op: "restore", target: "e1" }] } })).resolves.toBe("done");
    expect((await world.state.database.select().from(mapEntities).where(eq(mapEntities.mapId, map!.id))).map((item) => [item.id, item.removedAt, item.version]).sort()).toEqual([[parent!.id, null, 3], [child!.id, null, 3]].sort());
    const revisions = await world.state.database.select().from(mapRevisions);
    expect(revisions.map((item) => [item.itemId, item.action]).sort()).toEqual([[parent!.id, "restored"], [child!.id, "restored"]].sort());
    expect(revisions.map((item) => item.number).sort()).toEqual([1, 2]);
  });
  it("V-04g refuses restoring a child and connection when its parent cannot return", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "restore-blocked", message: "Traga de volta", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
    const old = new Date("2026-12-28T12:00:00Z");
    const recent = new Date("2026-12-29T12:00:00Z");
    const [grandparent] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Avô", removedAt: old }).returning();
    const [parent] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, parentId: grandparent!.id, type: "backend", name: "Pai", removedAt: recent }).returning();
    const [child] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, parentId: parent!.id, type: "worker", name: "Filha", removedAt: recent }).returning();
    const [outside] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Externa" }).returning();
    const [edge] = await world.state.database.insert(mapConnections).values({ mapId: claim.mapId, sourceId: child!.id, targetId: outside!.id, type: "calls", direction: "forward", removedAt: recent }).returning();
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await service.apply({ claim, references: [{ alias: "e1", kind: "entity", id: parent!.id, version: 1 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "restore", target: "e1" }] } });
    const saved = await world.state.database.select().from(mapEntities);
    expect(saved.find((item) => item.id === child!.id)?.removedAt).not.toBeNull();
    expect((await world.state.database.select().from(mapConnections)).find((item) => item.id === edge!.id)?.removedAt).not.toBeNull();
    expect((await world.state.database.select().from(mapChatRequests))[0]?.result).toMatchObject({ applied: [], refused: [{ label: "Pai" }, { label: "Filha" }, { label: "Filha → Externa" }] });
  });

});
