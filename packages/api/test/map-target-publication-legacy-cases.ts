import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { IssueAuthorGateway } from "../src/application/issue-author/issueAuthorGateway";
import { TaskWorkerController } from "../src/controllers/taskWorkerController";
import { TasksController } from "../src/controllers/tasksController";
import { DrizzleWorkerOperationDao } from "../src/infra/database/dao/tasks/drizzleTaskOperationDao";
import { mapEntities, projectMaps, taskDraftRevisions, taskMapLinks, tasks } from "../src/infra/database/schema";
import { createTasksRouter } from "../src/routers/tasks";
import { mapTargetPublicationCase } from "./map-target-publication-support";
import { draft } from "./task-api-support";

type Scenario = Awaited<ReturnType<typeof mapTargetPublicationCase>>;
const LEGACY_BODY = "## Contexto\n\nO total permanece antigo\n\n## Objetivo\n\nRecalcular total";
let scenario: Scenario | undefined;
afterEach(async () => { await scenario?.close(); scenario = undefined; });

async function addEntity(current: Scenario) {
  const [map] = await current.state.database.insert(projectMaps).values({ projectId: current.project.id }).returning();
  await current.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" });
}

async function startConversation(current: Scenario) {
  const router = createTasksRouter(new TasksController(current.taskDao, current.access));
  const api = router.createCaller({ principal: { userId: current.state.member.id, sessionId: current.sessionId }, requestId: "start" });
  const { taskId } = await api.start({ projectId: current.project.id, requestKey: crypto.randomUUID(), message: "Corrigir total" });
  const author: IssueAuthorGateway = { generate: async (input) => ({ protocolVersion: 1, operationId: input.operationId, executionId: input.executionId, result: { status: "draft_ready", draft: { ...draft, mapTargets: [], priorityPoints: null, labels: [] } }, activity: [] }) };
  await new TaskWorkerController(new DrizzleWorkerOperationDao(current.state.database), author, "legacy-publication").tick();
  return (await current.taskDao.findScoped(current.project.id, taskId))!;
}

async function publishAndCreate(current: Scenario, task: { id: string; version: number; currentRevisionId: string | null }) {
  const scope = { projectId: current.project.id, taskId: task.id, revisionId: task.currentRevisionId! };
  const preview = await current.caller().preview(scope);
  await current.caller().publish({ ...scope, requestKey: crypto.randomUUID(), expectedVersion: task.version, repositoryId: "202", previewHash: preview.previewHash });
  await current.worker.tick();
  expect(current.calls.create).toBe(1);
  expect(current.calls.lastCreate).toMatchObject({ body: preview.bodyMarkdown });
  expect(await current.taskDao.findScoped(current.project.id, task.id)).toMatchObject({ status: "published" });
  expect(await current.state.database.select().from(taskMapLinks)).toHaveLength(0);
  return preview;
}

describe("publication outside the target requirement", () => {
  it("V-04h publishes without a target when the map was empty from the start", async () => {
    scenario = await mapTargetPublicationCase({ activeItems: false });
    const task = await startConversation(scenario);
    expect(task.requiresMapTarget).toBe(false);
    await publishAndCreate(scenario, task);
  });

  it("V-04i publishes without a target when the map was built after the conversation started", async () => {
    scenario = await mapTargetPublicationCase({ activeItems: false });
    const task = await startConversation(scenario);
    await addEntity(scenario);
    await publishAndCreate(scenario, task);
  });

  it("V-04j publishes without a target when the map was emptied before publication", async () => {
    scenario = await mapTargetPublicationCase({ activeItems: false });
    await addEntity(scenario);
    const task = await startConversation(scenario);
    expect(task.requiresMapTarget).toBe(true);
    await expect(scenario.caller().preview({ projectId: scenario.project.id, taskId: task.id, revisionId: task.currentRevisionId! })).rejects.toMatchObject({ cause: { reason: "map_target_required" } });
    await scenario.state.database.update(mapEntities).set({ removedAt: new Date() });
    await publishAndCreate(scenario, task);
  });

  it("V-04k publishes a task and draft saved before the rule with the same body as before", async () => {
    scenario = await mapTargetPublicationCase({ activeItems: false, requiresMapTarget: false });
    await addEntity(scenario);
    await scenario.state.database.insert(taskDraftRevisions).values({ id: crypto.randomUUID(), taskId: scenario.taskId, revisionNumber: 8, parentRevisionId: scenario.revisionId, canonicalDraft: draft, createdByUserId: scenario.state.member.id });
    const [legacy] = await scenario.state.database.select().from(taskDraftRevisions).where(eq(taskDraftRevisions.revisionNumber, 8));
    await scenario.state.database.update(tasks).set({ currentRevisionId: legacy!.id }).where(eq(tasks.id, scenario.taskId));
    expect(legacy!.canonicalDraft).not.toHaveProperty("mapTargets");
    const preview = await publishAndCreate(scenario, (await scenario.taskDao.findScoped(scenario.project.id, scenario.taskId))!);
    expect(preview.bodyMarkdown).toBe(LEGACY_BODY);
  });
});
