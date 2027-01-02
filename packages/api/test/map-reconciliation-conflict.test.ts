import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { mapConnections, mapEntities, mapRevisions, taskMapProposalRuns, taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import { closeMapCycle, mapCycleWorld, type Answer } from "./map-cycle-support";
import { accepted, change, expectOnlyOutdated } from "./map-reconciliation-conflict-support";

afterEach(closeTaskFixture);
afterEach(closeMapCycle);

describe("map reconciliation conflicts", () => {
  it("rolls back a stale target, clears only its decision, and queues its retry", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values(links.map((link, index) => ({ reconciliationId: reconciliation.id, linkId: link.id, outcome: "changed", operations: [], itemVersions: index === 0 ? { [link.entityId]: 1 } : {}, explanation: "Mudança", decision: index === 0 ? "accepted" : "rejected", decisionReason: index ? "Manter" : null })));
    await dao.createRun({ reconciliationId: reconciliation.id, linkIds: [links[0]!.id], request: "Proposta", requestKey: "fd2d7d5d-2843-4e43-9485-c93a616b2415", hostId: "host-a", agent: "codex", model: "gpt-6.1", effort: null });
    const [run] = await setup.database.select().from(taskMapProposalRuns);
    await setup.database.update(taskMapProposalRuns).set({ state: "failed" }).where(eq(taskMapProposalRuns.id, run!.id));
    await setup.database.update(mapEntities).set({ version: 2 }).where(eq(mapEntities.id, links[0]!.entityId));
    const service = new MapReconciliationService(dao, () => new Date("2027-01-01T00:00:00Z"));
    await expect(service.conclude({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", version: reconciliation.version, hostId: "new-host", actorId: setup.ownerId })).rejects.toMatchObject({ code: "map_proposal_outdated", linkIds: [links[0]!.id] });
    const state = await dao.read({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a" });
    expect(state!.proposals.find((proposal) => proposal.linkId === links[0]!.id)).toMatchObject({ decision: null, version: 2 });
    expect(state!.proposals.find((proposal) => proposal.linkId === links[1]!.id)).toMatchObject({ decision: "rejected" });
    expect(state!.run).toMatchObject({ state: "queued", linkIds: [links[0]!.id], request: "Rever proposta após mudança no mapa.", hostId: "new-host" });
    await expect(setup.database.select().from(mapRevisions).where(eq(mapRevisions.taskId, setup.taskId))).resolves.toHaveLength(0);
  });
  it("rejects a conclusion when the approved code tree changed", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values(links.map((link) => ({ reconciliationId: reconciliation.id, linkId: link.id, outcome: "unchanged", operations: [], itemVersions: {}, explanation: "Igual", decision: "rejected", decisionReason: "Sem alteração" })));
    await expect(new MapReconciliationService(dao).conclude({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-b", version: reconciliation.version, hostId: "new-host", actorId: setup.ownerId })).rejects.toMatchObject({ code: "map_reconciliation_incomplete" });
    await expect(setup.database.select().from(mapRevisions).where(eq(mapRevisions.taskId, setup.taskId))).resolves.toHaveLength(0);
  });
});

describe("map reconciliation outdated by a change in the map", () => {
  it("V-09m asks again only for the target whose item the chat changed", async () => {
    const world = await accepted({ API: "Go", Banco: "Postgres", Worker: "Node" });
    await change(world, "API", { responsibility: "Mudou pelo chat" });
    await expectOnlyOutdated(world, "API");
    expect((await world.entity("Banco")).technology).toBeNull();
  });

  it("V-09m notices an item changed while the session was running", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await change(world, "API", { responsibility: "Mudou durante a sessão" });
    await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
    for (const name of ["API", "Banco", "Worker"]) await world.decide(name, "accepted");
    await expectOnlyOutdated(world, "API");
  });

  it("V-09m notices a change in a connection of the target", async () => {
    const protocol: Answer = (_alias, aliasOf) => ({ outcome: "changed", operations: [{ op: "update_connection", target: "c1", set: { protocol: "gRPC" }, clear: [] }] });
    const world = await accepted({ API: protocol, Banco: null, Worker: "Node" }, async (current) => {
      const [api, database] = [await current.entity("API"), await current.entity("Banco")];
      await current.setup.database.insert(mapConnections).values({ mapId: api.mapId, sourceId: api.id, targetId: database.id, type: "calls" });
    });
    await world.setup.database.update(mapConnections).set({ protocol: "HTTP", version: 2 });
    await expectOnlyOutdated(world, "API");
    expect((await world.setup.database.select().from(mapConnections))[0]!.protocol).toBe("HTTP");
  });

  it("V-09m asks again only for the target whose operation the map now refuses", async () => {
    const inside: Answer = (alias, aliasOf) => ({ outcome: "changed", operations: [{ op: "update_entity", target: alias, set: { parentId: aliasOf("Filho") }, clear: [] }] });
    const world = await accepted({ API: inside, Banco: "Postgres", Worker: "Node" }, async (current) => {
      const mapId = (await current.entity("API")).mapId;
      const [parent] = await current.setup.database.insert(mapEntities).values({ mapId, type: "backend", name: "Pai" }).returning();
      await current.setup.database.insert(mapEntities).values({ mapId, type: "backend", name: "Filho", parentId: parent!.id });
    });
    await change(world, "Pai", { parentId: (await world.entity("API")).id });
    await expectOnlyOutdated(world, "API");
  });
});
