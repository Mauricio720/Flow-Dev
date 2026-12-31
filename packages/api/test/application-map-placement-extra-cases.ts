import { expect, it } from "vitest";
import { mapEntities, mapPositions, mapRevisions } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { applicationMapWorld } from "./application-map-support";

it.each(["rename", "root"])("V-09f preserves unrelated figures and handles %s", async (action) => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "position-extra", message: "Altere", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const [parent] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Pai" }).returning();
  const [child] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, parentId: parent!.id, type: "backend", name: "Filha" }).returning();
  await world.state.database.insert(mapPositions).values([{ view: "system_design", entityId: parent!.id, x: 0, y: 0 }, { view: "system_design", entityId: child!.id, x: 5000, y: 5000 }]);
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references: [{ alias: "child", kind: "entity", id: child!.id, version: 1 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "update_entity", target: "child", set: action === "rename" ? { name: "Alterada" } : {}, clear: action === "root" ? ["parentId"] : [] }] } });
  const positions = await world.state.database.select().from(mapPositions);
  expect(positions.find((item) => item.entityId === parent!.id)).toMatchObject({ x: 0, y: 0 });
  const childPoint = positions.find((item) => item.entityId === child!.id);
  if (action === "rename") expect(childPoint).toMatchObject({ x: 5000, y: 5000 });
  else { expect(childPoint).not.toMatchObject({ x: 5000, y: 5000 }); expect(childPoint).not.toMatchObject({ x: 0, y: 0 }); }
  expect(await world.state.database.select().from(mapRevisions)).toHaveLength(1);
});

it("V-09d places the maximum number of requested creations without overlap", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "positions-limit", message: "Crie", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  const operations = Array.from({ length: 60 }, (_, index) => ({ op: "create_entity" as const, ref: `new${index}`, parent: null, fields: { type: "backend" as const, name: `API ${index}`, technology: null, responsibility: null, state: null, codeRefs: [] } }));
  await service.apply({ claim, references: [], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations } });
  const positions = await world.state.database.select().from(mapPositions);
  expect(positions).toHaveLength(60);
  for (const [index, point] of positions.entries()) {
    expect(positions.slice(index + 1).every((other) => Math.abs(point.x - other.x) >= 260 || Math.abs(point.y - other.y) >= 140)).toBe(true);
  }
  expect(await world.state.database.select().from(mapRevisions)).toHaveLength(60);
});
