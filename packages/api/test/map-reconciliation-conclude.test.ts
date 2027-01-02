import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { mapConnections, mapEntities, mapRevisions, projectMaps, taskMachines, taskMapProposals } from "../src/infra/database/schema";
import { MapProposalTriggerStep } from "../src/application/services/map-reconciliation/mapProposalTriggerStep";
import { DrizzleMapProposalTriggerDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapProposalTriggerDao";
import { MapReconciliationLog } from "../src/application/services/map-reconciliation/mapReconciliationLog";
import type { Operation } from "../src/application/application-map/mapOperations";
import { removalSet } from "../src/application/application-map/removalSet";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";

afterEach(closeTaskFixture);

describe("map reconciliation conclusion", () => {
  it("applies accepted changes once and returns the stored revisions to concurrent callers", async () => {
    const { setup, links: storedLinks } = await mapReconciliationWorld();
    const links = [...storedLinks].sort((left, right) => left.id.localeCompare(right.id));
    const [reconciliation, mapSnapshot] = await Promise.all([new DrizzleMapReconciliationDao(setup.database).ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 }), new DrizzleMapDao(setup.database).snapshot(setup.project.id)]);
    const root = mapSnapshot!.entities.find((entity) => entity.id === links[0]!.entityId)!;
    const [child] = await setup.database.insert(mapEntities).values({ mapId: (await setup.database.select().from(mapEntities))[0]!.mapId, parentId: root.id, type: "worker", name: "Internal" }).returning();
    await setup.database.insert(mapConnections).values({ mapId: (await setup.database.select().from(mapEntities))[0]!.mapId, sourceId: root.id, targetId: child!.id, type: "calls" });
    const snapshot = await new DrizzleMapDao(setup.database).snapshot(setup.project.id);
    const removal = removalSet(snapshot!, [root.id]);
    await setup.database.insert(taskMapProposals).values([
      { reconciliationId: reconciliation.id, linkId: links[0]!.id, outcome: "removed", operations: [{ op: "remove", target: root.id }], itemVersions: { [root.id]: root.version }, removal: { entityIds: [root.id], listHash: removal.listHash }, explanation: "Remover" , decision: "accepted", decidedBy: setup.ownerId },
      ...links.slice(1).map((link) => ({ reconciliationId: reconciliation.id, linkId: link.id, outcome: "unchanged", operations: [], itemVersions: {}, explanation: "Manter", decision: "rejected", decisionReason: "Não muda", decidedBy: setup.ownerId })),
    ]);
    const service = new MapReconciliationService(new DrizzleMapReconciliationDao(setup.database), () => new Date("2027-01-01T00:00:00Z"));
    const input = { taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", version: reconciliation.version, hostId: "new-host", actorId: setup.ownerId };
    const [first, second] = await Promise.all([service.conclude(input), service.conclude(input)]);
    expect([first.revisionFrom, first.revisionTo]).toEqual([3, 6]);
    expect(second).toMatchObject({ revisionFrom: 3, revisionTo: 6 });
    await expect(setup.database.select().from(mapRevisions).where(eq(mapRevisions.taskId, setup.taskId))).resolves.toHaveLength(3);
    await expect(setup.database.select().from(mapEntities).where(eq(mapEntities.id, root.id))).resolves.toMatchObject([{ removedAt: expect.any(Date) }]);
  });
  it("concludes with no new map revision when nothing was accepted", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values(links.map((link) => ({ reconciliationId: reconciliation.id, linkId: link.id, outcome: "unchanged", operations: [], itemVersions: {}, explanation: "Recusada", decision: "rejected", decisionReason: "Sem alteração" })));
    const result = await new MapReconciliationService(dao).conclude({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", version: reconciliation.version, hostId: "new-host", actorId: setup.ownerId });
    expect(result).toMatchObject({ revisionFrom: 3, revisionTo: 3, applied: 0, removed: 0 });
    await expect(setup.database.select().from(mapRevisions).where(eq(mapRevisions.taskId, setup.taskId))).resolves.toHaveLength(0);
  });
  it("refuses an undecided target without writing anything", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values({ reconciliationId: reconciliation.id, linkId: links[0]!.id, outcome: "unchanged", operations: [], itemVersions: {}, explanation: "Pendente" });
    await expect(new MapReconciliationService(dao).conclude({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", version: reconciliation.version, hostId: "new-host", actorId: setup.ownerId })).rejects.toMatchObject({ code: "map_reconciliation_incomplete" });
    await expect(setup.database.select().from(mapRevisions).where(eq(mapRevisions.taskId, setup.taskId))).resolves.toHaveLength(0);
  });
  it("V-09o and V-09l keep the same revisions and counts for a reconciliation created by the trigger", async () => {
    const world = await triggeredWorld();
    expect(world.reconciliation).toMatchObject({ revisionFrom: 3, revisionTo: null });
    await decide(world, [{ op: "update_entity", target: world.links[0]!.entityId!, set: { technology: "Go" }, clear: [] }]);
    const [first, second] = await Promise.all([world.service.conclude(world.input), world.service.conclude(world.input)]);
    const again = await world.service.conclude(world.input);
    const expected = { revisionFrom: 3, revisionTo: 4, applied: 1, removed: 0, decisions: { accepted: 1, rejected: 1, unchanged: 1 } };
    for (const result of [first, second, again]) expect(result).toMatchObject(expected);
    expect((await world.service.get(world.input))!.reconciliation).toMatchObject({ revisionFrom: 3, revisionTo: 4 });
    expect(world.lines).toHaveLength(3);
    for (const fields of world.lines) expect(fields).toMatchObject({ decisionsAccepted: 1, decisionsRejected: 1, decisionsUnchanged: 1, revisionFrom: 3, revisionTo: 4 });
    expect(JSON.stringify(world.lines)).not.toMatch(/Banco|Worker|Motivo|Ajustar/);
  });
  it("B-11 counts from the map revision right before the changes, including removed connections", async () => {
    const world = await triggeredWorld();
    const [edge] = await world.setup.database.insert(mapConnections).values({ mapId: world.mapId, sourceId: world.links[0]!.entityId!, targetId: world.links[1]!.entityId!, type: "calls" }).returning();
    await world.setup.database.update(projectMaps).set({ revisionNumber: 40 }).where(eq(projectMaps.id, world.mapId));
    await decide(world, [{ op: "remove", target: edge!.id }]);
    const first = await world.service.conclude(world.input);
    const second = await world.service.conclude(world.input);
    expect(first).toMatchObject({ revisionFrom: 40, revisionTo: 41, applied: 1, removed: 1, alreadyConcluded: false });
    expect(second).toMatchObject({ revisionFrom: 40, revisionTo: 41, applied: 1, removed: 1, alreadyConcluded: true });
  });
});

async function triggeredWorld() {
  const { setup, links: stored } = await mapReconciliationWorld();
  const links = [...stored].sort((left, right) => left.id.localeCompare(right.id));
  await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: "host" });
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const regression = { state: "approved", codeTree: "tree-a", endedAt: new Date(), executeSessionId: crypto.randomUUID(), startedBy: setup.ownerId, executor: { agent: "codex", model: "test", effort: null } };
  await new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(setup.database), reviews: { async findLatestByKind() { return regression as never; } }, publications: { async lastOpenedForTask() { return null; } }, code: { async current() { return "tree-a"; } }, reconciliations: dao, launch: async () => { throw new Error("sem sessão"); }, hostId: "host" }).run();
  const lines: Record<string, unknown>[] = [];
  const service = new MapReconciliationService(dao, undefined, new MapReconciliationLog({ info: (_event, fields) => lines.push(fields!), error: () => {} }));
  const { reconciliation } = (await dao.readLatest({ taskId: setup.taskId, projectId: setup.project.id }))!;
  const input = { taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", version: reconciliation.version, hostId: "host", actorId: setup.ownerId };
  return { setup, links, service, lines, input, reconciliation, mapId: links[0]!.mapId };
}
async function decide(world: Awaited<ReturnType<typeof triggeredWorld>>, operations: Operation[]) {
  const decisions = ["accepted", "rejected", "unchanged"];
  await world.setup.database.delete(taskMapProposals);
  await world.setup.database.insert(taskMapProposals).values(world.links.map((link, index) => ({ reconciliationId: world.reconciliation.id, linkId: link.id, outcome: index ? "unchanged" : "changed", operations: index ? [] : operations, itemVersions: {}, explanation: "Banco", decision: decisions[index], decisionReason: "Motivo" })));
}

