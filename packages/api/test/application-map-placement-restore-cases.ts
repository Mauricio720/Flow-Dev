import { expect, it } from "vitest";
import { mapConnections, mapEntities, mapPositions, mapRevisions } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { applicationMapWorld } from "./application-map-support";

it.each([true, false])("V-09f recomputes a restored figure's position with occupied=%s", async (occupied) => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "restore-position", message: "Restaure", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const [removed] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Antiga", removedAt: new Date("2026-12-29T12:00:00Z") }).returning();
  await world.state.database.insert(mapPositions).values({ view: "system_design", entityId: removed!.id, x: 0, y: 0 });
  const [existing] = occupied ? await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Existente" }).returning() : [undefined];
  if (existing) await world.state.database.insert(mapPositions).values({ view: "system_design", entityId: existing.id, x: 0, y: 0 });
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references: [{ alias: "r1", kind: "entity", id: removed!.id, version: 1 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "restore", target: "r1" }] } });
  const positions = await world.state.database.select().from(mapPositions);
  expect(positions.find((item) => item.entityId === removed!.id)).not.toMatchObject({ x: 0, y: 0 });
  if (existing) expect(positions.find((item) => item.entityId === existing.id)).toMatchObject({ x: 0, y: 0 });
  expect(await world.state.database.select().from(mapRevisions)).toMatchObject([{ itemId: removed!.id, action: "restored" }]);
});

it("V-09f places a restored entity near a connection restored in the same group", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "restore-edge", message: "Restaure", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const removedAt = new Date("2026-12-29T12:00:00Z");
  const [old] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Antiga", removedAt }).returning();
  const [anchor] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Âncora" }).returning();
  await world.state.database.insert(mapPositions).values([{ view: "system_design", entityId: old!.id, x: 0, y: 0 }, { view: "system_design", entityId: anchor!.id, x: 5000, y: 5000 }]);
  await world.state.database.insert(mapConnections).values({ mapId: claim.mapId, sourceId: old!.id, targetId: anchor!.id, type: "calls", direction: "forward", removedAt });
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references: [{ alias: "r1", kind: "entity", id: old!.id, version: 1 }], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "feito", operations: [{ op: "restore", target: "r1" }] } });
  const positions = await world.state.database.select().from(mapPositions);
  const restored = positions.find((item) => item.entityId === old!.id)!;
  expect(Math.hypot(restored.x - 5000, restored.y - 5000)).toBeLessThan(600);
  expect(positions.find((item) => item.entityId === anchor!.id)).toMatchObject({ x: 5000, y: 5000 });
  expect((await world.state.database.select().from(mapConnections))[0]?.removedAt).toBeNull();
  expect(await world.state.database.select().from(mapRevisions)).toHaveLength(2);
});
