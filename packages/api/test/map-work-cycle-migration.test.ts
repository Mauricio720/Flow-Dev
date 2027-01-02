import { afterEach, describe, expect, it } from "vitest";
import { mapEntities, mapEntityGuides, mapRevisions, projectMaps, taskAutomations, taskMapContextDeliveries, taskMapContexts, taskMapReconciliations, taskTerminalEvents, taskTerminalSessions } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture, seedTask, taskFixture } from "./task-api-support";
import { sessionValues, world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

describe("0084 map work cycle migration", () => {
  it("stores guide and context records against a task and map", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
    const [entity] = await setup.database.insert(mapEntities).values({ mapId: map.id, type: "backend", name: "API" }).returning();
    const [guide] = await setup.database.insert(mapEntityGuides).values({ mapId: map.id, entityId: entity.id, kind: "rule", name: "code-standards", path: ".agents/rules/code-standards.md", createdByUserId: setup.ownerId }).returning();
    const [context] = await setup.database.insert(taskMapContexts).values({ taskId: setup.taskId, number: 1, contentHash: "a".repeat(64), content: "Contexto versionado" }).returning();
    const [reconciliation] = await setup.database.insert(taskMapReconciliations).values({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "commit-a", revisionFrom: 1 }).returning();
    expect([guide.path, context.number, reconciliation.state]).toEqual([".agents/rules/code-standards.md", 1, "open"]);
  });

  it("rejects duplicate guides and context deliveries without exactly one destination", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
    const [entity] = await setup.database.insert(mapEntities).values({ mapId: map.id, type: "backend", name: "API" }).returning();
    const guide = { mapId: map.id, entityId: entity.id, kind: "rule", name: "code-standards", path: ".agents/rules/code-standards.md", createdByUserId: setup.ownerId } as const;
    await setup.database.insert(mapEntityGuides).values(guide);
    await expect(setup.database.insert(mapEntityGuides).values(guide)).rejects.toThrow();
    const [context] = await setup.database.insert(taskMapContexts).values({ taskId: setup.taskId, number: 1, contentHash: "b".repeat(64), content: "Contexto" }).returning();
    await expect(setup.database.insert(taskMapContextDeliveries).values({ contextId: context.id })).rejects.toThrow();
  });

  it("creates all cycle tables and the task reference on map revisions", async () => {
    const setup = await taskFixture();
    const tables = await setup.client`select to_regclass('map_entity_guides') as guides, to_regclass('task_map_contexts') as contexts, to_regclass('task_map_context_deliveries') as deliveries, to_regclass('task_map_reconciliations') as reconciliations, to_regclass('task_map_proposal_runs') as runs, to_regclass('task_map_proposals') as proposals`;
    const revisionColumn = await setup.client`select column_name from information_schema.columns where table_name = 'map_revisions' and column_name = 'task_id'`;
    expect(tables[0]).toEqual({ guides: "map_entity_guides", contexts: "task_map_contexts", deliveries: "task_map_context_deliveries", reconciliations: "task_map_reconciliations", runs: "task_map_proposal_runs", proposals: "task_map_proposals" });
    expect(revisionColumn).toEqual([{ column_name: "task_id" }]);
  });

  it("rolls back pending work and proposal sessions, preserves map history, and reapplies", async () => {
    const { setup, decisionId } = await world();
    const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
    const [entity] = await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
    const [revision] = await setup.database.insert(mapRevisions).values({ mapId: map!.id, number: 1, itemKind: "entity", itemId: entity!.id, action: "created", after: { name: "API" }, taskId: setup.taskId }).returning();
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { purpose: "map_reconciliation" })).returning();
    await setup.database.insert(taskTerminalEvents).values({ sessionId: session!.id, kind: "started", summary: "started" });
    await setup.database.insert(taskAutomations).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, state: "paused", stage: "publication", config: { execution: null, review: null, qa: null, regression: null }, stageRules: {}, pauseCode: "map_pending", pauseReason: "pending", requestKey: crypto.randomUUID() });
    await applyMigration(setup.client, "0084_map_work_cycle_rollback");
    expect(await setup.client`select state, pause_code from task_automations where task_id = ${setup.taskId}`).toEqual([{ state: "cancelled", pause_code: null }]);
    expect(await setup.client`select count(*)::int as count from task_terminal_sessions where id = ${session!.id}`).toEqual([{ count: 0 }]);
    expect(await setup.client`select id, number from map_revisions where id = ${revision!.id}`).toEqual([{ id: revision!.id, number: 1 }]);
    expect(await setup.client`select to_regclass('task_map_contexts') as contexts`).toEqual([{ contexts: null }]);
    await applyMigration(setup.client, "0084_map_work_cycle");
    expect(await setup.client`select to_regclass('task_map_proposals')::text as proposals`).toEqual([{ proposals: "task_map_proposals" }]);
  });
});
