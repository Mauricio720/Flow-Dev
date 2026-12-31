import { asc } from "drizzle-orm";
import { expect, it } from "vitest";
import type { ConnectionType, EntityType } from "../src/application/application-map/mapTypes";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { applyOperations, claimRequest, connectOp, createEntityOp, mapCaseWorld, type CaseWorld } from "./application-map-case-support";

type Model = { entities: [EntityType, string][]; links: [string, string, ConnectionType][] };

const MONOLITH: Model = {
  entities: [["frontend", "Web"], ["backend", "API"], ["database", "PostgreSQL"]],
  links: [["Web", "API", "calls"], ["API", "PostgreSQL", "reads"], ["API", "PostgreSQL", "writes"]],
};

const DISTRIBUTED: Model = {
  entities: [["frontend", "Loja"], ["frontend", "Painel"], ["backend", "Gateway"], ["backend", "Pedidos"], ["worker", "Faturamento"], ["queue", "Eventos"], ["database", "Banco"]],
  links: [["Loja", "Gateway", "calls"], ["Painel", "Gateway", "calls"], ["Gateway", "Pedidos", "calls"], ["Pedidos", "Banco", "writes"], ["Pedidos", "Eventos", "publishes"], ["Faturamento", "Eventos", "consumes"], ["Faturamento", "Banco", "reads"]],
};

async function build(world: CaseWorld, model: Model) {
  expect(await world.state.database.select().from(projectMaps)).toEqual([]);
  const claim = await claimRequest(world, world.ana);
  const operations = [...model.entities.map(([type, name]) => createEntityOp(name, type, name)), ...model.links.map(([source, target, type]) => connectOp(source, target, type))];
  await expect(applyOperations(world, { claim, operations })).resolves.toBe("done");
  return claim;
}

async function saved(world: CaseWorld) {
  const { database } = world.state;
  const entities = await database.select().from(mapEntities);
  const nameOf = new Map(entities.map((item) => [item.id, item.name]));
  const links = (await database.select().from(mapConnections)).map((item) => `${nameOf.get(item.sourceId)} ${item.type} ${nameOf.get(item.targetId)}`);
  const revisions = await database.select().from(mapRevisions).orderBy(asc(mapRevisions.number));
  const [request] = await database.select().from(mapChatRequests);
  return { entities: entities.map((item) => `${item.type} ${item.name}`).sort(), links: links.sort(), revisions, result: request!.result as { applied: { revision: number; label: string }[]; refused: unknown[] } };
}

const expectedEntities = (model: Model) => model.entities.map(([type, name]) => `${type} ${name}`).sort();
const expectedLinks = (model: Model) => model.links.map(([source, target, type]) => `${source} ${type} ${target}`).sort();

it("V-02a builds the US-01 monolith in a project without a map with revisions 1 to 6", async () => {
  const world = await mapCaseWorld();
  const claim = await build(world, MONOLITH);
  const map = await saved(world);
  expect(map.entities).toEqual(expectedEntities(MONOLITH));
  expect(map.links).toEqual(expectedLinks(MONOLITH));
  expect(map.revisions.map((item) => [item.number, item.action, item.itemKind, item.requestId])).toEqual([1, 2, 3, 4, 5, 6].map((number) => [number, "created", number <= 3 ? "entity" : "connection", claim.requestId]));
  expect(map.result.applied.map((item) => [item.revision, item.label])).toEqual([[1, "Web"], [2, "API"], [3, "PostgreSQL"], [4, "Web → API"], [5, "API → PostgreSQL"], [6, "API → PostgreSQL"]]);
  expect(map.result.refused).toEqual([]);
  expect(await world.state.database.select().from(projectMaps)).toMatchObject([{ revisionNumber: 6 }]);
});

it("V-02b builds the distributed system with 7 entities and a backend gateway", async () => {
  const world = await mapCaseWorld();
  await build(world, DISTRIBUTED);
  const map = await saved(world);
  expect(map.entities).toHaveLength(7);
  expect(map.entities).toEqual(expectedEntities(DISTRIBUTED));
  expect(map.entities).toContain("backend Gateway");
  expect(map.links).toEqual(expectedLinks(DISTRIBUTED));
  expect(map.result.applied).toHaveLength(14);
  expect(map.result.refused).toEqual([]);
});
