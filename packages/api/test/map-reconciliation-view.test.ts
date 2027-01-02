import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { proposalRemoval, readProposalMap } from "../src/infra/database/dao/map-reconciliation/mapProposalRemoval";
import { readMapReconciliationView } from "../src/infra/database/dao/map-reconciliation/mapReconciliationView";
import { taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";

afterEach(closeTaskFixture);

async function world() {
  const { setup, links: created } = await mapReconciliationWorld();
  const links = [...created].sort((left, right) => left.id.localeCompare(right.id));
  const [apiName, secondName] = links.map((link) => link.intent.replace("Ajustar ", ""));
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const scope = { taskId: setup.taskId, projectId: setup.project.id };
  const reconciliation = await dao.ensureForTree({ ...scope, codeTree: "tree-a", revisionFrom: 3 });
  const view = async () => readMapReconciliationView(setup.database, { ...scope, record: await dao.read({ ...scope, codeTree: "tree-a" }), situation: { state: "pending", pendingTargets: 3 } });
  return { setup, links, dao, scope, reconciliation, view, apiName, secondName };
}

describe("map reconciliation view", () => {
  it("V-12i shows before and after and the removal list, and accepts it by its hash", async () => {
    const { setup, links, dao, scope, reconciliation, view, apiName, secondName } = await world();
    await setup.database.insert(taskMapProposals).values([
      { reconciliationId: reconciliation.id, linkId: links[0]!.id, outcome: "changed", operations: [{ op: "update_entity", target: links[0]!.entityId!, set: { technology: "Rust" }, clear: [] }], explanation: "Troca" },
      { reconciliationId: reconciliation.id, linkId: links[1]!.id, outcome: "removed", operations: [{ op: "remove", target: links[1]!.entityId! }], explanation: "Saiu" },
    ]);
    const [api, database] = (await view()).targets;
    expect(api).toMatchObject({ name: apiName, proposal: { changes: [{ action: "updated", name: apiName, before: { technology: null }, after: { technology: "Rust" } }], removal: null } });
    expect(database!.proposal!.removal!.items).toEqual(expect.arrayContaining([expect.objectContaining({ label: secondName })]));
    const service = new MapReconciliationService(dao, undefined, undefined, async (input) => {
      const map = await readProposalMap(setup.database, input);
      return proposalRemoval(input.operations, map.snapshot!, map.references);
    });
    const decision = { ...scope, codeTree: "tree-a", linkId: links[1]!.id, version: 1, decision: "accepted" as const, actorId: setup.ownerId };
    await expect(service.decide({ ...decision, listHash: "outra" })).rejects.toMatchObject({ code: "map_decision_conflict" });
    await expect(service.decide({ ...decision, listHash: database!.proposal!.removal!.listHash })).resolves.toMatchObject({ decision: "accepted" });
    expect((await view()).targets[1]!.proposal).toMatchObject({ decision: "accepted", decidedByName: expect.any(String) });
  });

  it("asks for the confirmed list when a changed proposal removes its target", async () => {
    const { setup, links, dao, scope, reconciliation, view, secondName } = await world();
    await setup.database.insert(taskMapProposals).values({ reconciliationId: reconciliation.id, linkId: links[1]!.id, outcome: "changed", operations: [{ op: "remove", target: links[1]!.entityId! }], explanation: "Saiu" });
    const service = new MapReconciliationService(dao, undefined, undefined, async (input) => {
      const map = await readProposalMap(setup.database, input);
      return proposalRemoval(input.operations, map.snapshot!, map.references);
    });
    const decision = { ...scope, codeTree: "tree-a", linkId: links[1]!.id, version: 1, decision: "accepted" as const, actorId: setup.ownerId };
    await expect(service.decide(decision)).rejects.toMatchObject({ code: "map_decision_conflict" });
    const removal = (await view()).targets[1]!.proposal!.removal!;
    expect(removal.items).toEqual(expect.arrayContaining([expect.objectContaining({ label: secondName })]));
    await expect(service.decide({ ...decision, listHash: removal.listHash })).resolves.toMatchObject({ decision: "accepted" });
  });

  it("V-07p leaves a failed target open for a manual decision", async () => {
    const { setup, links, dao, reconciliation, view } = await world();
    const run = await dao.createRun({ reconciliationId: reconciliation.id, linkIds: [links[0]!.id], request: "Proponha", hostId: "host", agent: "claude", model: "opus", effort: "high" });
    await dao.finishRun({ id: run!.id, state: "failed", reason: "Limite de uso", revision: run!.revision });
    expect(await setup.database.select().from(taskMapProposals).where(eq(taskMapProposals.reconciliationId, reconciliation.id))).toMatchObject([{ linkId: links[0]!.id, outcome: null, decision: null }]);
    expect((await view()).targets[0]).toMatchObject({ failure: "Limite de uso", proposal: { outcome: null, version: 1 } });
  });
});
