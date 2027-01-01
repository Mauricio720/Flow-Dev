import "./map-links-router-isolation-cases";
import { afterEach, describe, expect, it } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { MapLinksController } from "../src/controllers/mapLinksController";
import { createMapLinksRouter } from "../src/routers/mapLinks";
import { MapLinkService } from "../src/application/services/map-links/mapLinkService";
import { DrizzleMapLinkDao } from "../src/infra/database/dao/map-links/mapLinkWriter";
import { DrizzleTaskDao } from "../src/infra/database/dao/tasks/drizzleTaskDao";
import { mapLinksFixture } from "./map-links-support";

let world: Awaited<ReturnType<typeof mapLinksFixture>> | undefined;
afterEach(async () => { if (world) await world.close(); world = undefined; });

describe("map links router", () => {
  it("lets a project member read, add, update, and remove links", async () => {
    world = await mapLinksFixture();
    const api = caller();
    const input = { projectId: world.project.id, taskId: world.taskId, kind: "entity" as const, itemId: world.entities[0]!.id, operation: "change" as const, intent: "Ajustar API" };
    const added = await api.add(input);
    expect(added.version).toBe(1);
    expect((await api.byTask({ projectId: input.projectId, taskId: input.taskId })).canEdit).toBe(true);
    const updated = await api.update({ projectId: input.projectId, taskId: input.taskId, linkId: added.id, version: 1, operation: "investigate", intent: "Investigar API" });
    expect(updated).toMatchObject({ version: 2, operation: "investigate", intent: "Investigar API" });
    await api.remove({ projectId: input.projectId, taskId: input.taskId, linkId: added.id, version: 2 });
    expect((await api.byTask({ projectId: input.projectId, taskId: input.taskId })).items).toHaveLength(0);
  });

  it("allows reads on archived repositories and denies writes", async () => {
    world = await mapLinksFixture();
    const api = caller(true);
    expect((await api.byTask({ projectId: world.project.id, taskId: world.taskId })).canEdit).toBe(false);
    const write = { projectId: world.project.id, taskId: world.taskId, kind: "entity" as const, itemId: world.entities[0]!.id, operation: "change" as const, intent: "Ajustar" };
    await expect(api.add(write)).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
    const added = await caller().add(write);
    await expect(api.update({ projectId: write.projectId, taskId: write.taskId, linkId: added.id, version: 1, operation: "investigate", intent: "Investigar" })).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
    await expect(api.remove({ projectId: write.projectId, taskId: write.taskId, linkId: added.id, version: 1 })).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
  });

  it("returns not found for inaccessible projects and foreign or missing tasks", async () => {
    world = await mapLinksFixture();
    const api = caller();
    await expect(api.byTask({ projectId: world.project.id, taskId: "00000000-0000-4000-8000-000000000099" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api.byItem({ projectId: world.project.id, kind: "entity", itemId: "00000000-0000-4000-8000-000000000099" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api.byTask({ projectId: "00000000-0000-4000-8000-000000000099", taskId: world.taskId })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller(false, "00000000-0000-4000-8000-000000000099").byItem({ projectId: world.project.id, kind: "entity", itemId: world.entities[0]!.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

function caller(archived = false, userId?: string) {
  const current = world!;
  const repository = { requireRead: async (actor: { userId: string }, projectId: string) => {
    if (projectId !== current.project.id || ![current.ownerId, current.readerId].includes(actor.userId)) throw new TaskError("project_unavailable");
    return { archived };
  }, requireWrite: async (actor: { userId: string }, projectId: string) => {
    const result = await repository.requireRead(actor, projectId);
    if (result.archived) throw new TaskError("repository_archived");
    return result;
  } } as never;
  const service = new MapLinkService(new DrizzleMapLinkDao(current.database), new DrizzleTaskDao(current.database));
  const router = createMapLinksRouter(new MapLinksController(service, repository));
  return router.createCaller({ principal: { userId: userId ?? current.readerId, sessionId: current.sessionId }, requestId: "map-links-test" });
}
