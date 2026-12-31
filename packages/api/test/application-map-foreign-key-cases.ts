import { expect, it } from "vitest";
import { mapConnections, mapEntities, projectMaps } from "../src/infra/database/schema";
import { applicationMapWorld, otherRepository } from "./application-map-support";

async function twoMaps() {
  const world = await applicationMapWorld();
  const { database } = world.state;
  const other = await world.state.project(otherRepository(), "Outra");
  const maps = await database.insert(projectMaps).values([{ projectId: world.project.id }, { projectId: other.id }]).returning();
  const [mine, partner, foreign] = await database.insert(mapEntities).values([{ mapId: maps[0]!.id, type: "backend", name: "Minha" }, { mapId: maps[0]!.id, type: "backend", name: "Parceira" }, { mapId: maps[1]!.id, type: "backend", name: "Alheia" }]).returning();
  return { database, mapId: maps[0]!.id, mine: mine!, partner: partner!, foreign: foreign! };
}

const violation = (constraint: string) => ({ cause: { code: "23503", constraint_name: constraint } });

it.each([
  ["source", "map_connections_source_fk"],
  ["target", "map_connections_target_fk"],
])("V-03e refuses in the database a connection whose %s belongs to another map", async (end, constraint) => {
  const { database, mapId, mine, foreign } = await twoMaps();
  const [sourceId, targetId] = end === "source" ? [foreign.id, mine.id] : [mine.id, foreign.id];
  await expect(database.insert(mapConnections).values({ mapId, sourceId, targetId, type: "calls" })).rejects.toMatchObject(violation(constraint));
  expect(await database.select().from(mapConnections)).toEqual([]);
});

it("V-03e refuses in the database a parent of another map and accepts the same links inside one map", async () => {
  const { database, mapId, mine, partner, foreign } = await twoMaps();
  await expect(database.insert(mapEntities).values({ mapId, parentId: foreign.id, type: "backend", name: "Filha" })).rejects.toMatchObject(violation("map_entities_parent_fk"));
  expect(await database.select().from(mapEntities)).toHaveLength(3);
  await database.insert(mapEntities).values({ mapId, parentId: mine.id, type: "backend", name: "Filha" });
  await database.insert(mapConnections).values({ mapId, sourceId: mine.id, targetId: partner.id, type: "calls" });
  expect(await database.select().from(mapEntities)).toHaveLength(4);
  expect(await database.select().from(mapConnections)).toHaveLength(1);
});
