import { expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapChatRequests, mapConnections, mapEntities, projectMaps, users } from "../src/infra/database/schema";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { DrizzleMapChatDao } from "../src/infra/database/dao/application-map/drizzleMapChatDao";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { applicationMapWorld, otherRepository } from "./application-map-support";

const choice = { provider: "claude" as const, model: "sonnet", effort: "medium" as const };
const fields = { type: "backend" as const, name: "Nova", technology: null, responsibility: null, state: null, codeRefs: [] };
const edgeFields = { type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null };

it("V-03d refuses removed parents and endpoints and an endpoint from another project", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "removed", message: "Atualize", levelId: null, selected: null });
  const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
  const [active, removed] = await world.state.database.insert(mapEntities).values([{ mapId: claim.mapId, type: "backend", name: "Ativa" }, { mapId: claim.mapId, type: "backend", name: "Removida" }]).returning();
  const other = await world.state.project(otherRepository(), "Outra");
  const [otherMap] = await world.state.database.insert(projectMaps).values({ projectId: other.id }).returning();
  const [foreign] = await world.state.database.insert(mapEntities).values({ mapId: otherMap!.id, type: "backend", name: "Outra" }).returning();
  const references = [active!, removed!, foreign!].map((item, index) => ({ alias: `e${index}`, kind: "entity" as const, id: item.id, version: item.version }));
  await world.state.database.update(mapEntities).set({ removedAt: new Date(), version: 2 }).where(eq(mapEntities.id, removed!.id));
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  await service.apply({ claim, choice, references, output: { kind: "changes", message: "feito", operations: [
    { op: "create_entity", ref: "new", parent: "e1", fields },
    { op: "update_entity", target: "e0", set: { parentId: "e1" }, clear: [] },
    { op: "create_connection", ref: "removed", source: "e0", target: "e1", fields: edgeFields },
    { op: "create_connection", ref: "foreign", source: "e0", target: "e2", fields: edgeFields },
  ] } });
  expect(await world.state.database.select().from(mapConnections)).toHaveLength(0);
  const [request] = await world.state.database.select().from(mapChatRequests).where(eq(mapChatRequests.id, claim.requestId));
  expect(request?.result).toMatchObject({ applied: [], refused: [{}, {}, {}, {}] });
});

it("V-03h serializes opposite parent changes without creating a cycle", async () => {
  const world = await applicationMapWorld();
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "seed", message: "seed", levelId: null, selected: null });
  const [map] = await world.state.database.select().from(projectMaps);
  await world.state.database.update(mapChatRequests).set({ state: "cancelled" });
  const entities = await world.state.database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "Alfa" }, { mapId: map!.id, type: "backend", name: "Beta" }]).returning();
  const [bruno] = await world.state.database.insert(users).values({ name: "Bruno", email: "bruno-cycle@test.invalid" }).returning();
  const chat = new MapChatService(new DrizzleMapChatDao(world.state.database), { requireRead: async () => ({}), requireWrite: async () => ({}) }, () => "host-bruno");
  await chat.send({ userId: bruno!.id }, { projectId: world.project.id, requestKey: "bruno", message: "Mova", levelId: null, selected: null });
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "ana", message: "Mova", levelId: null, selected: null });
  const worker = new DrizzleMapChatWorkerDao(world.state.database);
  const [ana, second] = await Promise.all([worker.claim("host-ana"), worker.claim("host-bruno")]);
  const references = entities.map((item, index) => ({ alias: `e${index}`, kind: "entity" as const, id: item.id, version: item.version }));
  const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  const output = (target: string, parentId: string) => ({ kind: "changes" as const, message: "feito", operations: [{ op: "update_entity" as const, target, set: { parentId }, clear: [] }] });
  await Promise.all([service.apply({ claim: ana!, choice, references, output: output("e0", "e1") }), service.apply({ claim: second!, choice, references, output: output("e1", "e0") })]);
  const saved = await world.state.database.select().from(mapEntities);
  expect(saved.filter((item) => item.parentId !== null)).toHaveLength(1);
  const results = (await world.state.database.select().from(mapChatRequests)).map((item) => item.result).filter(Boolean);
  expect(results).toEqual(expect.arrayContaining([expect.objectContaining({ refused: [expect.objectContaining({ reason: "A mudança criaria um ciclo na hierarquia." })] })]));
});
