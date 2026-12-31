import { describe, expect, it, vi } from "vitest";
import { mapEntities, projectMaps } from "../src/infra/database/schema";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { MapQueryService } from "../src/application/services/application-map/mapQueryService";
import { ReadAccessGate } from "../src/application/services/projects/readAccessGate";
import { applicationMapWorld } from "./application-map-support";

describe("application map view", () => {
  it("V-08h returns only version metadata when the known revision and layout are current", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "view", message: "Crie API", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const access = new ReadAccessGate({ requireRead: async () => ({ archived: false }) });
    const query = new MapQueryService({ dao: new DrizzleMapDao(world.state.database), access });
    await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API" });
    const view = await query.view(world.ana, { projectId: world.project.id });
    if (!view.changed) throw new Error("Expected a changed map.");
    await world.state.database.update(projectMaps).set({ revisionNumber: 1 });
    await expect(query.view(world.ana, { projectId: world.project.id, known: { revision: 1, layout: 0 } })).resolves.toEqual({ changed: false, readOnlyReason: null });
    await world.state.database.update(mapEntities).set({ name: "Pedidos" });
    await world.state.database.update(projectMaps).set({ revisionNumber: 2 });
    await expect(query.view(world.ana, { projectId: world.project.id, known: { revision: 1, layout: 0 } })).resolves.toMatchObject({ changed: true, revision: 2, entities: [{ name: "Pedidos" }] });
    await world.state.database.update(projectMaps).set({ layoutVersion: 1 });
    await expect(query.view(world.ana, { projectId: world.project.id, known: { revision: 2, layout: 0 } })).resolves.toMatchObject({ changed: true, revision: 2, layout: 1, entities: [{ name: "Pedidos" }] });
  });

  it("V-08h does not load the map while the known version is current", async () => {
    const world = await applicationMapWorld();
    const dao = new DrizzleMapDao(world.state.database);
    const full = vi.spyOn(dao, "snapshot");
    const version = vi.spyOn(dao, "version");
    const query = new MapQueryService({ dao, access: new ReadAccessGate({ requireRead: async () => ({ archived: true }) }) });
    const view = (known?: { revision: number; layout: number }) => query.view(world.ana, { projectId: world.project.id, known });
    const unchanged = { changed: false, readOnlyReason: "O repositório está arquivado." };
    await expect(view({ revision: 0, layout: 0 })).resolves.toEqual(unchanged);
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "known", message: "Crie API", levelId: null, selected: null });
    await world.state.database.update(projectMaps).set({ revisionNumber: 3, layoutVersion: 2 });
    await expect(view({ revision: 3, layout: 2 })).resolves.toEqual(unchanged);
    expect(full).not.toHaveBeenCalled();
    for (const known of [{ revision: 2, layout: 2 }, { revision: 3, layout: 1 }, { revision: 0, layout: 0 }]) await expect(view(known)).resolves.toMatchObject({ changed: true, revision: 3, layout: 2 });
    expect(full).toHaveBeenCalledTimes(3);
    version.mockClear();
    await expect(view()).resolves.toMatchObject({ changed: true, revision: 3 });
    expect(version).not.toHaveBeenCalled();
  });

  it("checks access before reading the version of the map", async () => {
    const world = await applicationMapWorld();
    const dao = new DrizzleMapDao(world.state.database);
    const version = vi.spyOn(dao, "version");
    const query = new MapQueryService({ dao, access: new ReadAccessGate({ requireRead: async () => { throw new Error("denied"); } }) });
    await expect(query.view(world.ana, { projectId: world.project.id, known: { revision: 0, layout: 0 } })).rejects.toThrow("denied");
    expect(version).not.toHaveBeenCalled();
  });

  it("V-08j returns an empty map without creating project_maps", async () => {
    const world = await applicationMapWorld();
    const access = new ReadAccessGate({ requireRead: async () => ({ archived: true }) });
    const query = new MapQueryService({ dao: new DrizzleMapDao(world.state.database), access });
    await expect(query.view(world.ana, { projectId: world.project.id })).resolves.toEqual({ changed: true, revision: 0, layout: 0, entities: [], connections: [], positions: [], readOnlyReason: "O repositório está arquivado." });
    expect(await world.state.database.select().from(projectMaps)).toEqual([]);
  });
});
