import "./application-map-apply-model-cases";
import "./application-map-apply-revision-cases";
import "./application-map-placement-extra-cases";
import "./application-map-placement-apply-cases";
import { describe, expect, it } from "vitest";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { applicationMapWorld } from "./application-map-support";

const NOW = new Date("2026-12-30T12:00:00.000Z");

describe("application map changes", () => {
  it("V-02a applies entity operations with sequential revisions", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "apply-one", message: "Crie a API", levelId: null, selected: null });
    const claim = await new DrizzleMapChatWorkerDao(world.state.database, () => NOW).claim("host-ana");
    expect(claim).not.toBeNull();
    const dao = new DrizzleMapDao(world.state.database, () => NOW);
    const service = new MapChangeService(dao, { requireWrite: async () => ({}) }, () => NOW);
    await expect(service.apply({ claim: claim!, references: [], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Criei a API.", operations: [{ op: "create_entity", ref: "new-api", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] } }] } })).resolves.toBe("done");
    expect(await world.state.database.select().from(mapEntities)).toMatchObject([{ name: "API", type: "backend", version: 1 }]);
    expect(await world.state.database.select().from(mapRevisions)).toMatchObject([{ number: 1, action: "created", itemKind: "entity", authorUserId: world.state.member.id }]);
    expect(await world.state.database.select().from(projectMaps)).toMatchObject([{ revisionNumber: 1 }]);
  });

  it("V-02b resolves references created earlier in the same request", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "references", message: "Crie e conecte", levelId: null, selected: null });
    const claim = await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana");
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await service.apply({ claim: claim!, references: [], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Criei o fluxo.", operations: [
      { op: "create_entity", ref: "e1", parent: null, fields: { type: "frontend", name: "Web", technology: null, responsibility: null, state: null, codeRefs: [] } },
      { op: "create_entity", ref: "e2", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] } },
      { op: "create_connection", ref: "c1", source: "e1", target: "e2", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
    ] } });
    expect(await world.state.database.select().from(mapEntities)).toHaveLength(2);
    expect(await world.state.database.select().from(mapConnections)).toMatchObject([{ type: "calls", direction: "forward" }]);
    expect((await world.state.database.select().from(mapChatRequests))[0]?.result).toMatchObject({ applied: [{ label: "Web" }, { label: "API" }, { label: "Web → API" }] });
  });
  it("V-01f persists an entity moved using its parent's alias", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "move", message: "Mova", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
    const entities = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, type: "backend", name: "Filha" }, { mapId: claim.mapId, type: "backend", name: "Pai" }]).returning();
    const references = entities.map((item, index) => ({ alias: `e${index}`, kind: "entity" as const, id: item.id, version: item.version }));
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await service.apply({ claim, references, choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Movida", operations: [{ op: "update_entity", target: "e0", set: { parentId: "e1" }, clear: [] }] } });
    expect(await world.state.database.select().from(mapEntities)).toEqual(expect.arrayContaining([expect.objectContaining({ id: entities[0]!.id, parentId: entities[1]!.id })]));
  });

  it("V-02d skips unchanged entity and connection fields and records a real change", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "unchanged", message: "Atualize", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
    const entities = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, type: "backend", name: "API" }, { mapId: claim.mapId, type: "backend", name: "Dados" }]).returning();
    const [edge] = await world.state.database.insert(mapConnections).values({ mapId: claim.mapId, sourceId: entities[0]!.id, targetId: entities[1]!.id, type: "calls", direction: "forward", protocol: "HTTP" }).returning();
    const references = [{ alias: "e1", kind: "entity" as const, id: entities[0]!.id, version: 1 }, { alias: "c1", kind: "connection" as const, id: edge!.id, version: 1 }];
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
    await service.apply({ claim, references, choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "update_entity", target: "e1", set: { name: "API" }, clear: [] }, { op: "update_connection", target: "c1", set: { protocol: "HTTP" }, clear: ["evidence"] }, { op: "update_connection", target: "c1", set: { protocol: "gRPC" }, clear: [] }] } });
    expect(await world.state.database.select().from(mapRevisions)).toMatchObject([{ itemId: edge!.id, action: "updated" }]);
    expect((await world.state.database.select().from(mapConnections))[0]).toMatchObject({ version: 2, protocol: "gRPC" });
    expect((await world.state.database.select().from(mapChatRequests))[0]?.result).toMatchObject({ applied: [{ itemId: edge!.id, label: "API → Dados" }], refused: [] });
  });

});
