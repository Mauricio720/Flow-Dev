import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { MapGuideService } from "../src/application/services/map-guides/mapGuideService";
import { createProjectGuideSource } from "../src/infra/comprehensionComposition";
import { DrizzleMapGuideDao } from "../src/infra/database/dao/map-guides/drizzleMapGuideDao";
import { mapEntities, mapEntityGuides, mapRevisions, projectLocalCheckouts, projectMaps } from "../src/infra/database/schema";
import { closeComprehensionWorld, comprehensionWorld, HOST_ID, linkFolder } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

describe("map guides", () => {
  it("stores guide metadata without changing the map revision", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId, { ".agents/rules/code-standards.md": "# Code standards" });
    const target = await entity(world);
    const service = serviceOf(world);
    const options = await service.options(world.ana, world.project.id);
    if (options.kind !== "ready") throw new Error("Guide catalog unavailable");
    const [guide] = options.items;
    const added = await service.add({ actor: world.ana, projectId: world.project.id, entityId: target.entityId, kind: "rule", path: guide!.path });
    expect(added).toMatchObject({ kind: "rule", name: "code-standards", path: ".agents/rules/code-standards.md", createdByName: expect.any(String), createdAt: expect.any(Date) });
    expect(await world.database.select().from(mapRevisions)).toEqual([]);
  });

  it("rejects paths outside the personal guide catalog and deduplicates repeat additions", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId, { ".agents/rules/code-standards.md": "# Code standards", ".claude/rules/code-standards.md": "# Code standards" });
    await linkFolder(world, world.bruno.userId, { ".agents/rules/code-standards.md": "# Code standards", ".claude/rules/code-standards.md": "# Code standards" });
    const target = await entity(world);
    const service = serviceOf(world);
    const options = await service.options(world.ana, world.project.id);
    if (options.kind !== "ready") throw new Error("Guide catalog unavailable");
    const [rule] = options.items.filter((item) => item.kind === "rule");
    expect(rule?.otherPaths).toEqual([".claude/rules/code-standards.md"]);
    await expect(service.add({ actor: world.ana, projectId: world.project.id, entityId: target.entityId, kind: "rule", path: "../private.md" })).rejects.toMatchObject({ reason: "map_guide_invalid" });
    const added = await service.add({ actor: world.ana, projectId: world.project.id, entityId: target.entityId, kind: "rule", path: rule!.otherPaths[0]! });
    const repeated = await service.add({ actor: world.bruno, projectId: world.project.id, entityId: target.entityId, kind: "rule", path: rule!.otherPaths[0]! });
    expect(repeated.id).toBe(added.id);
    expect((await service.byEntity(world.project.id, target.entityId))?.map((item) => item.id)).toEqual([added.id]);
  });

  it("enforces the 20 guide limit when distinct additions race", async () => {
    const world = await comprehensionWorld();
    const files = Object.fromEntries(Array.from({ length: 21 }, (_, index) => [`.agents/rules/r${index}.md`, `# Rule ${index}`]));
    await linkFolder(world, world.ana.userId, files);
    const target = await entity(world);
    const service = serviceOf(world);
    const options = await service.options(world.ana, world.project.id);
    if (options.kind !== "ready") throw new Error("Guide catalog unavailable");
    for (const guide of options.items.slice(0, 19)) await service.add({ actor: world.ana, projectId: world.project.id, entityId: target.entityId, kind: guide.kind, path: guide.path });
    const raced = await Promise.allSettled(options.items.slice(19, 21).map((guide) => service.add({ actor: world.ana, projectId: world.project.id, entityId: target.entityId, kind: guide.kind, path: guide.path })));
    expect(raced.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(raced.filter((result) => result.status === "rejected")).toMatchObject([{ reason: { reason: "map_guide_invalid" } }]);
    expect((await service.byEntity(world.project.id, target.entityId))?.length).toBe(20);
  });

  it("removes an existing guide after its local folder disappears", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId, { ".agents/rules/code-standards.md": "# Code standards" });
    const target = await entity(world);
    const service = serviceOf(world);
    const added = await service.add({ actor: world.ana, projectId: world.project.id, entityId: target.entityId, kind: "rule", path: ".agents/rules/code-standards.md" });
    await world.database.delete(projectLocalCheckouts).where(eq(projectLocalCheckouts.userId, world.ana.userId));
    await service.remove(world.project.id, added.id);
    expect(await world.database.select().from(mapEntityGuides)).toEqual([]);
  });
});

async function entity(world: Awaited<ReturnType<typeof comprehensionWorld>>) {
  const [map] = await world.database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  const [row] = await world.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
  return { mapId: map!.id, entityId: row!.id };
}

function serviceOf(world: Awaited<ReturnType<typeof comprehensionWorld>>) {
  return new MapGuideService(new DrizzleMapGuideDao(world.database), createProjectGuideSource(world.database, HOST_ID));
}
