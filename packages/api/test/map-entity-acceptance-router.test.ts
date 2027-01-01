import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { MapEntityAcceptanceService } from "../src/application/services/map-links/mapEntityAcceptanceService";
import { MapEntityAcceptanceController } from "../src/controllers/mapEntityAcceptanceController";
import { TasksController } from "../src/controllers/tasksController";
import { DrizzleMapEntityAcceptanceDao } from "../src/infra/database/dao/map-links/drizzleMapEntityAcceptanceDao";
import { mapEntities, projectMaps } from "../src/infra/database/schema";
import { createTasksRouter } from "../src/routers/tasks";
import { closeTaskFixture, draft, seedTask, taskFixture } from "./task-api-support";

let world: Awaited<ReturnType<typeof taskFixture>> | undefined;
afterEach(async () => { if (world) await closeTaskFixture(); world = undefined; });

describe("map entity acceptance route", () => {
  it("requires the task author and current administrator", async () => {
    world = await routerFixture();
    const caller = createCaller(world.readerId);
    await expect(caller.acceptMapEntity(input(world))).rejects.toMatchObject({ cause: { reason: "author_required" } });
  });

  it("requires an active repository and denies the archived author", async () => {
    world = await routerFixture({ archived: true });
    await expect(createCaller(world.ownerId).acceptMapEntity(input(world))).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
    expect(await world.database.select().from(mapEntities)).toHaveLength(1);
  });

  it("denies the author after administrator access is removed", async () => {
    world = await routerFixture({ admin: false });
    await expect(createCaller(world.ownerId).acceptMapEntity(input(world))).rejects.toMatchObject({ cause: { reason: "admin_required" } });
  });

  it("can accept then remove the task link without removing the planned map entity", async () => {
    world = await routerFixture();
    const caller = createCaller(world.ownerId);
    const accepted = await caller.acceptMapEntity(input(world));
    const saved = await caller.saveDraft({ ...input(world), expectedVersion: accepted.version, baseRevisionId: accepted.revision.id, requestKey: crypto.randomUUID(), draft: { ...draft, mapTargets: [] }, evidenceBindings: [] });
    expect(saved.revisionNumber).toBe(9);
    expect((await world.database.select().from(mapEntities)).find((entity) => entity.name === "Fila")).toMatchObject({ name: "Fila", state: "planned" });
  });

  it("can remove the proposal through draft save without touching the map", async () => {
    world = await routerFixture();
    await createCaller(world.ownerId).saveDraft({ ...input(world), draft: { ...draft, mapTargets: [] }, evidenceBindings: [] });
    expect((await world.database.select().from(mapEntities)).filter((entity) => entity.name === "Fila")).toHaveLength(0);
  });
});

async function routerFixture(options: { archived?: boolean; admin?: boolean } = {}) {
  const setup = await taskFixture();
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
  await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "Pai" });
  const proposed = { kind: "new_entity", proposalId: setup.proposalId, intent: "Criar fila", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null };
  await seedTask(setup, { canonicalDraft: { ...draft, mapTargets: [proposed] } });
  const repositoryAccess = { requireRead: async () => ({ githubId: "202", nodeId: "R_202" }), requireWrite: async () => { if (options.archived) throw new TaskError("repository_archived"); }, authoring: { requireAdmin: async () => { if (options.admin === false) throw new TaskError("admin_required"); } } } as never;
  const controller = new MapEntityAcceptanceController(setup.taskDao, repositoryAccess, new MapEntityAcceptanceService(new DrizzleMapEntityAcceptanceDao(setup.database)));
  const tasksController = new TasksController(setup.taskDao, repositoryAccess);
  return { ...setup, controller, tasksController };
}

function createCaller(userId: string) { const current = world as Awaited<ReturnType<typeof routerFixture>>; return createTasksRouter(current.tasksController, undefined, { mapEntityAcceptance: current.controller }).createCaller({ principal: { userId, sessionId: current.sessionId }, requestId: "map-acceptance" }); }

function input(setup: Awaited<ReturnType<typeof routerFixture>>) { return { projectId: setup.project.id, taskId: setup.taskId, requestKey: "00000000-0000-4000-8000-000000000071", expectedVersion: 7, baseRevisionId: setup.revisionId, proposalId: setup.proposalId }; }
