import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities, taskDraftRevisions, taskMapLinks, taskPublicationAttempts } from "../src/infra/database/schema";
import { PublicationReconciler } from "../src/application/services/tasks/publicationReconciler";
import { TaskPublicationController } from "../src/controllers/taskPublicationController";
import { DrizzleTaskPublicationDao } from "../src/infra/database/dao/tasks/drizzleTaskPublicationDao";
import { createTasksRouter } from "../src/routers/tasks";
import { insertPublishedLinks } from "../src/infra/database/dao/map-links/publishedLinks";
import { mapTargetPublicationCase } from "./map-target-publication-support";
import { draft } from "./task-api-support";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

describe("links created with issue publication", () => {
  it("records only linked targets from the approved revision with version and author", async () => {
    const scenario = await mapTargetPublicationCase({ targets: ({ activeId }) => [{ kind: "entity", itemId: activeId, operation: "create", intent: "Criar fila", baseRevision: 12, name: "Fila", type: "queue" }, { kind: "new_entity", proposalId: "proposal-1", intent: "Proposta pendente", name: "Pendente", type: "queue", parentId: null, technology: null, responsibility: null }] });
    close = scenario.close;
    const preview = await scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId });
    await scenario.caller().publish({ projectId: scenario.project.id, taskId: scenario.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, revisionId: scenario.revisionId, repositoryId: "202", previewHash: preview.previewHash });
    await scenario.worker.tick();
    const links = await scenario.state.database.select().from(taskMapLinks).where(eq(taskMapLinks.taskId, scenario.taskId));
    expect(links).toMatchObject([{ entityId: expect.any(String), connectionId: null, operation: "create", intent: "Criar fila", baseRevision: 12, version: 1, createdByUserId: scenario.state.member.id, updatedByUserId: scenario.state.member.id }]);
  });

  it("uses the approved revision and ignores repeated recording", async () => {
    const scenario = await mapTargetPublicationCase({ targets: ({ activeId }) => [{ kind: "entity", itemId: activeId, operation: "investigate", intent: "Aprovada", baseRevision: 8, name: "Fila", type: "queue" }] });
    close = scenario.close;
    const preview = await scenario.caller().preview({ projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId });
    const accepted = await scenario.caller().publish({ projectId: scenario.project.id, taskId: scenario.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, revisionId: scenario.revisionId, repositoryId: "202", previewHash: preview.previewHash });
    await scenario.state.database.insert(taskDraftRevisions).values({ taskId: scenario.taskId, revisionNumber: 8, parentRevisionId: scenario.revisionId, canonicalDraft: { ...draft, mapTargets: [] }, createdByUserId: scenario.state.member.id });
    await scenario.worker.tick();
    const [row] = await scenario.state.database.select().from(taskPublicationAttempts).where(eq(taskPublicationAttempts.id, accepted.attemptId));
    await insertPublishedLinks(scenario.state.database, { taskId: row!.taskId, attemptId: row!.id, operationId: row!.operationId, revisionId: row!.revisionId, publisherUserId: row!.publisherUserId, repositoryId: row!.repositoryId, publisherGithubId: row!.publisherGithubId, owner: row!.approvedOwner, name: row!.approvedName, title: row!.titleSnapshot, bodyMarkdown: row!.bodySnapshot, outcome: "created", issueNumber: row!.issueNumber, receipt: row!.verifiedReceipt as never }, new Date("2026-12-31T12:00:00.000Z"));
    const links = await scenario.state.database.select().from(taskMapLinks).where(eq(taskMapLinks.taskId, scenario.taskId));
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ operation: "investigate", intent: "Aprovada", baseRevision: 8 });
  });

  it("V-05b records the same links when an uncertain publication is confirmed later", async () => {
    let entityId = "";
    const scenario = await mapTargetPublicationCase({ creation: { status: "uncertain", reason: "delivery_unknown" }, targets: ({ activeId }) => { entityId = activeId; return [{ kind: "entity", itemId: activeId, operation: "create", intent: "Criar fila", baseRevision: 12, name: "Fila", type: "queue" }]; } });
    close = scenario.close;
    await publish(scenario);
    await scenario.worker.tick();
    expect(await scenario.state.database.select().from(taskMapLinks)).toHaveLength(0);
    const publications = new DrizzleTaskPublicationDao(scenario.state.database);
    const receipt = { issueId: "4101", nodeId: "ISSUE41", number: 41, url: "https://github.com/acme/private/issues/41", repositoryId: "202", publisherGithubId: "88", assigneeGithubIds: [], createdAt: "2026-10-01T12:00:00.000Z" };
    const reconciler = new PublicationReconciler({ tasks: scenario.taskDao, publications, repositories: scenario.access, issues: { find: async () => receipt } });
    const controller = new TaskPublicationController(scenario.taskDao, publications, scenario.access, scenario.github, undefined, undefined, reconciler);
    const api = createTasksRouter(undefined, controller).createCaller({ principal: { userId: scenario.state.member.id, sessionId: scenario.sessionId }, requestId: "verify" });
    await expect(api.reconcilePublication({ projectId: scenario.project.id, taskId: scenario.taskId, requestKey: crypto.randomUUID(), expectedVersion: 9 })).resolves.toMatchObject({ status: "published" });
    expect(await scenario.state.database.select().from(taskMapLinks)).toMatchObject([{ taskId: scenario.taskId, entityId, operation: "create", intent: "Criar fila", baseRevision: 12, version: 1, createdByUserId: scenario.state.member.id }]);
    expect(scenario.calls.create).toBe(1);
  });

  it("V-05c completes the publication and records the link of an item removed after dispatch", async () => {
    let entityId = "";
    const scenario = await mapTargetPublicationCase({ targets: ({ activeId }) => { entityId = activeId; return [{ kind: "entity", itemId: activeId, operation: "change", intent: "Revisar fila", baseRevision: 5, name: "Fila", type: "queue" }]; } });
    close = scenario.close;
    const create = scenario.github.create;
    scenario.github.create = async (input) => { await scenario.state.database.update(mapEntities).set({ removedAt: new Date() }).where(eq(mapEntities.id, entityId)); return create(input); };
    await publish(scenario);
    await scenario.worker.tick();
    expect(await scenario.taskDao.findScoped(scenario.project.id, scenario.taskId)).toMatchObject({ status: "published", lastError: null });
    expect(await scenario.state.database.select().from(taskMapLinks)).toMatchObject([{ entityId, intent: "Revisar fila", baseRevision: 5 }]);
    expect((await scenario.taskDao.mapSnapshot(scenario.project.id))?.entities.find((entity) => entity.id === entityId)?.removedAt).toEqual(expect.any(String));
  });
});

async function publish(scenario: Awaited<ReturnType<typeof mapTargetPublicationCase>>) {
  const scope = { projectId: scenario.project.id, taskId: scenario.taskId, revisionId: scenario.revisionId };
  const preview = await scenario.caller().preview(scope);
  await scenario.caller().publish({ ...scope, requestKey: crypto.randomUUID(), expectedVersion: 7, repositoryId: "202", previewHash: preview.previewHash });
}
