import { afterEach, describe, expect, it } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { MapGuideService } from "../src/application/services/map-guides/mapGuideService";
import { MapGuidesController } from "../src/controllers/mapGuidesController";
import { createProjectGuideSource } from "../src/infra/comprehensionComposition";
import { DrizzleMapGuideDao } from "../src/infra/database/dao/map-guides/drizzleMapGuideDao";
import { mapEntities, mapEntityGuides, projectMaps } from "../src/infra/database/schema";
import { createMapGuidesRouter } from "../src/routers/mapGuides";
import { closeComprehensionWorld, comprehensionWorld, HOST_ID, linkFolder } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

describe("map guides router", () => {
  it("lets a member read links, list local options, add and remove", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId, { ".agents/rules/code-standards.md": "# Code standards" });
    const entityId = await addEntity(world);
    const api = caller(world);
    const options = await api.options({ projectId: world.project.id });
    expect(options).toMatchObject({ kind: "ready", items: [{ kind: "rule", name: "code-standards", path: ".agents/rules/code-standards.md" }] });
    const added = await api.add({ projectId: world.project.id, entityId, kind: "rule", path: ".agents/rules/code-standards.md" });
    expect(await api.byEntity({ projectId: world.project.id, entityId })).toMatchObject({ canEdit: true, items: [{ id: added.id, createdByName: expect.any(String) }] });
    await api.remove({ projectId: world.project.id, guideId: added.id });
    expect((await api.byEntity({ projectId: world.project.id, entityId })).items).toEqual([]);
  });

  it("returns links without a folder and denies all writes on archived repositories", async () => {
    const world = await comprehensionWorld();
    const entityId = await addEntity(world);
    await world.database.insert(mapEntityGuides).values({ mapId: (await world.database.select().from(projectMaps))[0]!.id, entityId, kind: "spec", name: "contratos", path: "docs/contratos/spec.md", createdByUserId: world.ana.userId });
    expect(await caller(world).options({ projectId: world.project.id })).toEqual({ kind: "checkout_missing" });
    const archived = caller(world, world.ana.userId, true);
    expect(await archived.byEntity({ projectId: world.project.id, entityId })).toMatchObject({ canEdit: false, items: [{ path: "docs/contratos/spec.md" }] });
    await expect(archived.options({ projectId: world.project.id })).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
    await expect(archived.add({ projectId: world.project.id, entityId, kind: "rule", path: "rule.md" })).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
    await expect(archived.remove({ projectId: world.project.id, guideId: "00000000-0000-4000-8000-000000000099" })).rejects.toMatchObject({ cause: { reason: "repository_archived" } });
  });

  it("returns not found for an inaccessible project or entity", async () => {
    const world = await comprehensionWorld();
    const entityId = await addEntity(world);
    const api = caller(world, world.carla.userId);
    await expect(api.byEntity({ projectId: world.project.id, entityId })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api.options({ projectId: world.project.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api.add({ projectId: world.project.id, entityId, kind: "rule", path: "rule.md" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api.remove({ projectId: world.project.id, guideId: "00000000-0000-4000-8000-000000000099" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller(world).byEntity({ projectId: world.project.id, entityId: "00000000-0000-4000-8000-000000000099" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

async function addEntity(world: Awaited<ReturnType<typeof comprehensionWorld>>) {
  const [map] = await world.database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  const [entity] = await world.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
  return entity!.id;
}

function caller(world: Awaited<ReturnType<typeof comprehensionWorld>>, userId = world.ana.userId, archived = false) {
  const repository = { requireRead: async (actor: { userId: string }, projectId: string) => {
    if (projectId !== world.project.id || ![world.ana.userId, world.bruno.userId].includes(actor.userId)) throw new TaskError("project_unavailable");
    return { archived };
  }, requireWrite: async (actor: { userId: string }, projectId: string) => {
    const result = await repository.requireRead(actor, projectId);
    if (result.archived) throw new TaskError("repository_archived");
    return result;
  } } as never;
  const service = new MapGuideService(new DrizzleMapGuideDao(world.database), createProjectGuideSource(world.database, HOST_ID));
  return createMapGuidesRouter(new MapGuidesController(service, repository)).createCaller({ principal: { userId, sessionId: "map-guide-test" }, requestId: "map-guide-test" });
}
