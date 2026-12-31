import { expect, it } from "vitest";
import { mapChatRequests, mapConnections, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { applyOperations, claimRequest, createEntityOp, mapCaseWorld, referenceTo, type CaseWorld } from "./application-map-case-support";

export async function seedBackend(world: CaseWorld) {
  const { database } = world.state;
  const [map] = await database.insert(projectMaps).values({ projectId: world.project.id }).returning();
  const mapId = map!.id;
  const [backend] = await database.insert(mapEntities).values({ mapId, type: "backend", name: "Backend" }).returning();
  const [api, jobs, web, banco] = await database.insert(mapEntities).values([
    { mapId, parentId: backend!.id, type: "backend", name: "API" },
    { mapId, parentId: backend!.id, type: "worker", name: "Jobs" },
    { mapId, type: "frontend", name: "Web" },
    { mapId, type: "database", name: "Banco" },
  ]).returning();
  await database.insert(mapConnections).values([
    { mapId, sourceId: web!.id, targetId: backend!.id, type: "calls" },
    { mapId, sourceId: api!.id, targetId: banco!.id, type: "writes" },
    { mapId, sourceId: jobs!.id, targetId: banco!.id, type: "reads" },
  ]);
  return { backend: backend!, reference: referenceTo("e1", "entity", backend!) };
}

const CASCADE = ["API", "API → Banco", "Backend", "Jobs", "Jobs → Banco", "Web → Backend"];

it.each([
  ["outside it", null, CASCADE],
  ["inside it", "e1", [...CASCADE, "Fila"].sort()],
])("V-04a lists the Backend cascade without removing and creates the queue of the same request %s", async (_where, parent, expected) => {
  const world = await mapCaseWorld();
  const { backend, reference } = await seedBackend(world);
  const claim = await claimRequest(world, world.ana);
  await applyOperations(world, { claim, references: [reference], operations: [{ op: "remove", target: "e1" }, { ...createEntityOp("q", "queue", "Fila"), parent }] });
  const [request] = await world.state.database.select().from(mapChatRequests);
  const removal = request!.removal as { items: { label: string }[]; listHash: string };
  expect(removal.items.map((item) => item.label).sort()).toEqual(expected);
  expect(request).toMatchObject({ removalState: "pending", result: { applied: [{ label: "Fila", action: "created" }], refused: [] } });
  const entities = await world.state.database.select().from(mapEntities);
  const connections = await world.state.database.select().from(mapConnections);
  expect([...entities, ...connections].filter((item) => item.removedAt !== null)).toEqual([]);
  expect(entities.find((item) => item.name === "Fila")).toMatchObject({ type: "queue", parentId: parent ? backend.id : null });
  expect(await world.state.database.select().from(mapRevisions)).toHaveLength(1);
});
