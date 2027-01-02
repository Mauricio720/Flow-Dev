import { afterEach, describe, expect, it } from "vitest";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import { mapRequirementReader } from "../src/infra/mapSituationComposition";
import { MapReconciliationReader } from "../src/application/services/map-reconciliation/mapReconciliationReader";

afterEach(closeTaskFixture);

describe("map reconciliation DAO", () => {
  it("deduplicates simultaneous creation for a code tree and its active run", async () => {
    const { setup } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const input = { taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 };
    const reconcs = await Promise.all([dao.ensureForTree(input), dao.ensureForTree(input)]);
    expect(new Set(reconcs.map((item) => item.id)).size).toBe(1);
    const runInput = { reconciliationId: reconcs[0]!.id, linkIds: null, request: "Proponha", hostId: "host-a", agent: "claude", model: "opus", effort: "high" };
    const runs = await Promise.all([dao.createRun(runInput), dao.createRun(runInput)]);
    expect(runs.filter(Boolean)).toHaveLength(1);
  });

  it("counts undecided proposals only for the requested code version", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-current", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values([{ reconciliationId: reconciliation.id, linkId: links[0]!.id, outcome: "changed", operations: [], itemVersions: {}, explanation: "API" }, { reconciliationId: reconciliation.id, linkId: links[1]!.id, outcome: "unchanged", operations: [], itemVersions: {}, explanation: "Banco", decision: "accepted" }]);
    const reader = new MapReconciliationReader(dao, mapRequirementReader(setup.database));
    await expect(reader.situation({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-current" })).resolves.toEqual({ state: "preparing", pendingTargets: 2 });
    await setup.database.insert(taskMapProposals).values({ reconciliationId: reconciliation.id, linkId: links[2]!.id, outcome: "changed", operations: [], itemVersions: {}, explanation: "Worker" });
    await expect(reader.situation({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-current" })).resolves.toEqual({ state: "pending", pendingTargets: 2 });
    await expect(reader.situation({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-other" })).resolves.toEqual({ state: "preparing", pendingTargets: 3 });
  });
});
