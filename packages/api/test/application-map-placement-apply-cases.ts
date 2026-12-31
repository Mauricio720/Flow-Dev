import { expect, it } from "vitest";
import { mapConnections, mapEntities, mapPositions, mapRevisions } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { applicationMapWorld } from "./application-map-support";

const choice = { provider: "claude" as const, model: "sonnet", effort: "medium" as const };
const fields = { type: "backend" as const, name: "Nova", technology: null, responsibility: null, state: null, codeRefs: [] };
const edge = { type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null };

it("V-09d places a new entity by its linked neighbor from the same request without moving others", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "near", message: "Crie", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const [parent] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Pai" }).returning();
  const entities = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, parentId: parent!.id, type: "backend", name: "Ligada" }, { mapId: claim.mapId, parentId: parent!.id, type: "backend", name: "Outra" }]).returning();
  await world.state.database.insert(mapPositions).values([{ view: "system_design", entityId: entities[0]!.id, x: 5000, y: 5000 }, { view: "system_design", entityId: entities[1]!.id, x: 0, y: 0 }]);
  const references = [{ alias: "parent", kind: "entity" as const, id: parent!.id, version: 1 }, { alias: "linked", kind: "entity" as const, id: entities[0]!.id, version: 1 }];
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references, choice, output: { kind: "changes", message: "feito", operations: [{ op: "create_entity", ref: "new", parent: "parent", fields }, { op: "create_connection", ref: "edge", source: "new", target: "linked", fields: edge }] } });
  const [created] = (await world.state.database.select().from(mapEntities)).filter((item) => item.name === "Nova");
  const positions = await world.state.database.select().from(mapPositions);
  const point = positions.find((item) => item.entityId === created!.id)!;
  expect(Math.hypot(point.x - 5000, point.y - 5000)).toBeLessThan(600);
  expect(positions).toEqual(expect.arrayContaining([{ view: "system_design", entityId: entities[0]!.id, x: 5000, y: 5000 }, { view: "system_design", entityId: entities[1]!.id, x: 0, y: 0 }]));
  expect(await world.state.database.select().from(mapConnections)).toHaveLength(1);
});

it("V-09d ignores occupied coordinates in other levels and removed figures", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "empty-level", message: "Crie", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const [parent] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Pai" }).returning();
  const [removed] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, parentId: parent!.id, type: "backend", name: "Removida", removedAt: new Date() }).returning();
  await world.state.database.insert(mapPositions).values([{ view: "system_design", entityId: parent!.id, x: 5000, y: 5000 }, { view: "system_design", entityId: removed!.id, x: 0, y: 0 }]);
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references: [{ alias: "parent", kind: "entity", id: parent!.id, version: 1 }], choice, output: { kind: "changes", message: "feito", operations: [{ op: "create_entity", ref: "new", parent: "parent", fields }, { op: "create_connection", ref: "outside", source: "new", target: "parent", fields: edge }] } });
  const [created] = (await world.state.database.select().from(mapEntities)).filter((item) => item.name === "Nova");
  expect((await world.state.database.select().from(mapPositions)).find((item) => item.entityId === created!.id)).toMatchObject({ x: 0, y: 0 });
});

it("V-09f moving to another parent finds a free position and does not move existing figures", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "move-level", message: "Mova", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const parents = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, type: "backend", name: "A" }, { mapId: claim.mapId, type: "backend", name: "B" }]).returning();
  const entities = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, parentId: parents[0]!.id, type: "backend", name: "Mover" }, { mapId: claim.mapId, parentId: parents[1]!.id, type: "backend", name: "Vizinha" }]).returning();
  await world.state.database.insert(mapPositions).values([{ view: "system_design", entityId: entities[0]!.id, x: 5000, y: 5000 }, { view: "system_design", entityId: entities[1]!.id, x: 0, y: 0 }]);
  const references = [{ alias: "mover", kind: "entity" as const, id: entities[0]!.id, version: 1 }, { alias: "parent", kind: "entity" as const, id: parents[1]!.id, version: 1 }];
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references, choice, output: { kind: "changes", message: "feito", operations: [{ op: "update_entity", target: "mover", set: { parentId: "parent" }, clear: [] }] } });
  const positions = await world.state.database.select().from(mapPositions);
  expect(positions.find((item) => item.entityId === entities[0]!.id)).not.toMatchObject({ x: 5000, y: 5000 });
  expect(positions.find((item) => item.entityId === entities[0]!.id)).not.toMatchObject({ x: 0, y: 0 });
  expect(positions.find((item) => item.entityId === entities[1]!.id)).toMatchObject({ x: 0, y: 0 });
  expect(await world.state.database.select().from(mapRevisions)).toHaveLength(1);
});

it("V-09d places a new chain from the end linked to an existing figure", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "chain", message: "Crie", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const [anchor] = await world.state.database.insert(mapEntities).values({ mapId: claim.mapId, type: "backend", name: "Âncora" }).returning();
  await world.state.database.insert(mapPositions).values({ view: "system_design", entityId: anchor!.id, x: 5000, y: 5000 });
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, references: [{ alias: "anchor", kind: "entity", id: anchor!.id, version: 1 }], choice, output: { kind: "changes", message: "feito", operations: [
    { op: "create_entity", ref: "a", parent: null, fields: { ...fields, name: "A" } },
    { op: "create_entity", ref: "b", parent: null, fields: { ...fields, name: "B" } },
    { op: "create_connection", ref: "ab", source: "a", target: "b", fields: edge },
    { op: "create_connection", ref: "bc", source: "b", target: "anchor", fields: edge },
  ] } });
  const entities = await world.state.database.select().from(mapEntities);
  const positions = await world.state.database.select().from(mapPositions);
  const point = (name: string) => positions.find((item) => item.entityId === entities.find((item) => item.name === name)?.id)!;
  expect(Math.hypot(point("B").x - 5000, point("B").y - 5000)).toBeLessThan(600);
  expect(Math.hypot(point("A").x - point("B").x, point("A").y - point("B").y)).toBeLessThan(600);
  expect(point("A")).not.toMatchObject({ x: point("B").x, y: point("B").y });
});
