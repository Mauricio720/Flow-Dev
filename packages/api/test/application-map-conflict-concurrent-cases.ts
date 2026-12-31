import { asc, eq } from "drizzle-orm";
import { expect, it } from "vitest";
import type { Operation } from "../src/application/application-map/mapOperations";
import type { MapChatClaim } from "../src/application/database/dao/mapChatWorkerDao";
import { mapChatRequests, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { applyOperations, createEntityOp, mapCaseWorld, referenceTo, renameOp, NOW, type CaseWorld } from "./application-map-case-support";

type Result = { applied: { label: string }[]; refused: { label: string; reason: string }[] };
const CONFLICT = "Outra pessoa mudou este item durante o pedido.";

async function twoRunningRequests(world: CaseWorld) {
  const { database } = world.state;
  const [map] = await database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  const entities = await database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "API" }, { mapId: map!.id, type: "database", name: "Banco" }]).returning();
  const send = (actor: { userId: string }, hostId: string) => world.dao.submit({ projectId: world.project.id, userId: actor.userId, requestKey: hostId, hostId, message: "Mude", context: { levelId: null, selected: null } });
  await send(world.ana, "host-ana");
  await send(world.admin, "host-bruno");
  const claims = new DrizzleMapChatWorkerDao(database, () => NOW);
  const [ana, bruno] = await Promise.all([claims.claim("host-ana"), claims.claim("host-bruno")]);
  return { entities, ana: ana!, bruno: bruno!, references: entities.map((item, index) => referenceTo(`e${index + 1}`, "entity", item)) };
}

async function resultOf(world: CaseWorld, claim: MapChatClaim) {
  const [row] = await world.state.database.select().from(mapChatRequests).where(eq(mapChatRequests.id, claim.requestId));
  return row!.result as Result;
}

it("V-03b saves the queue of the refused request and separates applied from refused", async () => {
  const world = await mapCaseWorld();
  const { ana, bruno, references } = await twoRunningRequests(world);
  const change = (claim: MapChatClaim, person: string) => applyOperations(world, { claim, references, operations: [renameOp("e1", `API de ${person}`), createEntityOp("q", "queue", `Fila de ${person}`)] });
  await expect(Promise.all([change(ana, "Ana"), change(bruno, "Bruno")])).resolves.toEqual(["done", "done"]);
  const results = [{ person: "Ana", ...await resultOf(world, ana) }, { person: "Bruno", ...await resultOf(world, bruno) }];
  const [winner, loser] = results.sort((left, right) => left.refused.length - right.refused.length);
  expect(winner!.refused).toEqual([]);
  expect(winner!.applied.map((item) => item.label)).toEqual([`API de ${winner!.person}`, `Fila de ${winner!.person}`]);
  expect(loser!.applied.map((item) => item.label)).toEqual([`Fila de ${loser!.person}`]);
  expect(loser!.refused).toEqual([{ label: `API de ${winner!.person}`, reason: CONFLICT }]);
  const names = (await world.state.database.select().from(mapEntities)).map((item) => item.name).sort();
  expect(names).toEqual([`API de ${winner!.person}`, "Banco", "Fila de Ana", "Fila de Bruno"]);
});

it("V-03c saves simultaneous changes to different items with consecutive revision numbers", async () => {
  const world = await mapCaseWorld();
  const { ana, bruno, references } = await twoRunningRequests(world);
  const change = (claim: MapChatClaim, operation: Operation) => applyOperations(world, { claim, references, operations: [operation] });
  await expect(Promise.all([change(ana, renameOp("e1", "Pedidos")), change(bruno, renameOp("e2", "Catálogo"))])).resolves.toEqual(["done", "done"]);
  expect((await world.state.database.select().from(mapEntities)).map((item) => [item.name, item.version]).sort()).toEqual([["Catálogo", 2], ["Pedidos", 2]]);
  const revisions = await world.state.database.select().from(mapRevisions).orderBy(asc(mapRevisions.number));
  expect(revisions.map((item) => item.number)).toEqual([1, 2]);
  expect(revisions.map((item) => item.authorUserId).sort()).toEqual([world.ana.userId, world.admin.userId].sort());
  for (const claim of [ana, bruno]) expect(await resultOf(world, claim)).toMatchObject({ refused: [], applied: [{}] });
  expect(await world.state.database.select().from(projectMaps)).toMatchObject([{ revisionNumber: 2 }]);
});
