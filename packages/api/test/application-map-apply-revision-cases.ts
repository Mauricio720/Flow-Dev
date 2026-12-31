import { asc, eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { applyOperations, claimRequest, connectOp, createEntityOp, mapCaseWorld, referenceTo, renameOp, NOW, type CaseWorld } from "./application-map-case-support";

const LATER = new Date(NOW.getTime() + 3_600_000);

async function seedApi(world: CaseWorld) {
  const claim = await claimRequest(world, world.ana);
  const operations = [createEntityOp("web", "frontend", "Web"), createEntityOp("api", "backend", "API"), createEntityOp("db", "database", "Banco"), connectOp("web", "api", "calls"), connectOp("api", "db", "writes")];
  await applyOperations(world, { claim, operations });
  const [api] = await world.state.database.select().from(mapEntities).where(eq(mapEntities.name, "API"));
  return { claim, api: api! };
}

const revisionsOf = (world: CaseWorld) => world.state.database.select().from(mapRevisions).orderBy(asc(mapRevisions.number));

it("V-02c renames an entity keeping its ID and connections, with the name before and after", async () => {
  const world = await mapCaseWorld();
  const { api } = await seedApi(world);
  const before = await world.state.database.select().from(mapConnections).orderBy(mapConnections.id);
  const claim = await claimRequest(world, world.ana, LATER);
  await applyOperations(world, { claim, at: LATER, references: [referenceTo("e1", "entity", api)], operations: [renameOp("e1", "Pedidos")] });
  expect((await world.state.database.select().from(mapEntities).where(eq(mapEntities.id, api.id)))[0]).toMatchObject({ name: "Pedidos", version: 2 });
  expect(await world.state.database.select().from(mapEntities)).toHaveLength(3);
  expect(await world.state.database.select().from(mapConnections).orderBy(mapConnections.id)).toEqual(before);
  const added = (await revisionsOf(world)).slice(5);
  expect(added).toMatchObject([{ number: 6, action: "updated", itemId: api.id, before: { id: api.id, name: "API" }, after: { id: api.id, name: "Pedidos" } }]);
});

it("V-02e continues the numbering for another person with author, date and originating request", async () => {
  const world = await mapCaseWorld();
  const { claim: first } = await seedApi(world);
  const second = await claimRequest(world, world.admin, LATER);
  await applyOperations(world, { claim: second, at: LATER, operations: [createEntityOp("q", "queue", "Fila"), createEntityOp("w", "worker", "Consumidor")] });
  const revisions = await revisionsOf(world);
  expect(revisions.map((item) => item.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  for (const item of revisions.slice(0, 5)) expect(item).toMatchObject({ authorUserId: world.ana.userId, requestId: first.requestId, createdAt: NOW });
  for (const item of revisions.slice(5)) expect(item).toMatchObject({ authorUserId: world.admin.userId, requestId: second.requestId, createdAt: LATER, action: "created" });
  const [request] = await world.state.database.select().from(mapChatRequests).where(eq(mapChatRequests.id, second.requestId));
  expect(request?.result).toMatchObject({ applied: [{ revision: 6, label: "Fila" }, { revision: 7, label: "Consumidor" }] });
  expect(await world.state.database.select().from(projectMaps)).toMatchObject([{ revisionNumber: 7 }]);
});
