import { afterEach, describe, expect, it } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { AssignedIssueError } from "../src/application/services/assigned-issues/assignedIssueErrors";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { MapReconciliationController } from "../src/controllers/mapReconciliationController";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { createMapReconciliationRouter } from "../src/routers/mapReconciliation";
import { taskMapProposals } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";

afterEach(closeTaskFixture);

describe("map reconciliation router", () => {
  it("returns canDecide for the operator and denies a reader and archived writes", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values(links.map((link) => ({ reconciliationId: reconciliation.id, linkId: link.id, outcome: null, operations: [], itemVersions: {}, explanation: null })));
    const api = caller(setup, new MapReconciliationService(dao), { archived: false });
    expect(await api.get({ projectId: setup.project.id, taskId: setup.taskId })).toMatchObject({ canDecide: true, reconciliation: { id: reconciliation.id } });
    await expect(caller(setup, new MapReconciliationService(dao), { reader: true }).decide({ projectId: setup.project.id, taskId: setup.taskId, linkId: links[0]!.id, version: 1, decision: "unchanged" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await caller(setup, new MapReconciliationService(dao), { archived: true }).get({ projectId: setup.project.id, taskId: setup.taskId })).toMatchObject({ canDecide: false });
    await expect(caller(setup, new MapReconciliationService(dao), { archived: true }).decide({ projectId: setup.project.id, taskId: setup.taskId, linkId: links[0]!.id, version: 1, decision: "unchanged" })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });
  it("uses the current machine for an adjustment after a machine change", async () => {
    const { setup, links } = await mapReconciliationWorld();
    const dao = new DrizzleMapReconciliationDao(setup.database);
    const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values({ reconciliationId: reconciliation.id, linkId: links[0]!.id, outcome: "changed", operations: [], itemVersions: {} });
    const old = await dao.createRun({ reconciliationId: reconciliation.id, linkIds: [links[0]!.id], request: "Anterior", hostId: "old-host", agent: "claude", model: "sonnet", effort: "high" });
    await dao.finishRun({ id: old!.id, state: "failed", revision: old!.revision });
    const result = await caller(setup, new MapReconciliationService(dao)).adjust({ projectId: setup.project.id, taskId: setup.taskId, linkId: links[0]!.id, version: 1, request: "Ajustar", requestKey: crypto.randomUUID() });
    expect(result).toMatchObject({ hostId: "host", agent: "claude", model: "sonnet" });
  });
});

function caller(setup: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"], service: MapReconciliationService, options: { archived?: boolean; reader?: boolean } = {}) {
  const actorId = options.reader ? setup.readerId : setup.ownerId;
  const authorization = { requireRead: async () => {}, requireOperate: async () => { if (options.reader) throw new AssignedIssueError("operator_required"); } } as never;
  const repositories = { requireRead: async () => ({ archived: options.archived ?? false }), requireWrite: async () => { if (options.archived) throw new TaskError("repository_archived"); } } as never;
  const controller = new MapReconciliationController(service, authorization, repositories, { hostId: "host", agent: "codex", model: "gpt-6.1", effort: "high" }, async () => "tree-a");
  return createMapReconciliationRouter(controller).createCaller({ principal: { userId: actorId, sessionId: setup.sessionId }, requestId: "map-reconciliation-test" });
}
