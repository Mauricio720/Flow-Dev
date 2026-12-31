import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities, mapPositions, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { applicationMapWorld, otherRepository } from "./application-map-support";

describe("application map positions", () => {
  it("V-09e increments layout without adding a content revision", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "move", message: "Mover", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" }).returning();
    const dao = new DrizzleMapDao(world.state.database);
    await expect(dao.movePositions({ projectId: world.project.id, positions: [{ entityId: entity!.id, x: 120, y: 240 }] })).resolves.toBe(1);
    expect(await world.state.database.select().from(mapPositions)).toMatchObject([{ entityId: entity!.id, x: 120, y: 240 }]);
    expect(await world.state.database.select().from(mapRevisions)).toEqual([]);
    expect(await world.state.database.select().from(projectMaps)).toMatchObject([{ layoutVersion: 1 }]);
  });

  it("V-09g rejects positions from another project without writing any position", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "move-invalid", message: "Mover", levelId: null, selected: null });
    const otherProject = await world.state.project(otherRepository(), "Second");
    await world.service.send(world.ana, { projectId: otherProject.id, requestKey: "move-other", message: "Mapa", levelId: null, selected: null });
    const [otherMap] = await world.state.database.select().from(projectMaps).where(eq(projectMaps.projectId, otherProject.id));
    const [entity] = await world.state.database.insert(mapEntities).values({ mapId: otherMap!.id, type: "backend", name: "API de outro projeto" }).returning();
    const dao = new DrizzleMapDao(world.state.database);
    await expect(dao.movePositions({ projectId: world.project.id, positions: [{ entityId: entity!.id, x: 1, y: 1 }] })).resolves.toBe(-1);
    expect(await world.state.database.select().from(mapPositions)).toEqual([]);
  });
});
