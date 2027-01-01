import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { mapEntities, mapPositions, mapRevisions, projectMaps, taskDraftRevisions } from "../src/infra/database/schema";
import { DrizzleMapEntityAcceptanceDao } from "../src/infra/database/dao/map-links/drizzleMapEntityAcceptanceDao";
import { taskFixture, seedTask, closeTaskFixture, draft } from "./task-api-support";

let world: Awaited<ReturnType<typeof taskFixture>> | undefined;
afterEach(async () => { if (world) await closeTaskFixture(); world = undefined; });

describe("accept proposed map entities with PostgreSQL", () => {
  it("V-06a creates a planned entity with position and map revision, and replaces its proposal in the draft", async () => {
    world = await setupAcceptance();
    const result = await accept(world);
    expect((await world.database.select().from(mapEntities)).find((entity) => entity.id === result.entityId)).toMatchObject({ id: result.entityId, name: "Fila", state: "planned", parentId: null });
    expect(await world.database.select().from(mapRevisions)).toMatchObject([{ itemId: result.entityId, action: "created", authorUserId: world.ownerId, requestId: null }]);
    expect(await world.database.select().from(mapPositions)).toEqual([{ view: "system_design", entityId: result.entityId, x: 0, y: 0 }]);
    expect(await world.database.select({ revision: projectMaps.revisionNumber }).from(projectMaps)).toEqual([{ revision: 2 }]);
    expect(result.revision.canonicalDraft.mapTargets).toEqual([{ kind: "entity", itemId: result.entityId, operation: "create", intent: "Criar a fila", baseRevision: 2, name: "Fila", type: "queue" }]);
  });

  it("replays the same request key without creating a second entity", async () => {
    world = await setupAcceptance();
    const first = await accept(world);
    const replay = await accept(world);
    expect(replay).toMatchObject({ entityId: first.entityId, version: first.version, revision: { id: first.revision.id } });
    expect(await world.database.select().from(mapEntities)).toHaveLength(2);
  });

  it("V-06d rolls back map and draft changes when the map refuses a removed parent", async () => {
    world = await setupAcceptance({ parentRemoved: true });
    await expect(accept(world)).rejects.toMatchObject({ reason: "map_entity_refused", fieldErrors: { reason: "A entidade onde a parte nova entraria não está mais no mapa." } });
    expect(await world.database.select().from(mapEntities)).toHaveLength(1);
    expect(await world.database.select().from(mapRevisions)).toHaveLength(0);
    expect(await world.database.select().from(taskDraftRevisions)).toHaveLength(1);
  });

  it("V-06e rejects the 301st active entity without changing either record", async () => {
    world = await setupAcceptance({ fillMap: true });
    await expect(accept(world)).rejects.toMatchObject({ reason: "map_entity_refused", fieldErrors: { reason: "O mapa atingiu o limite de 300 entidades ativas." } });
    expect(await world.database.select().from(mapRevisions)).toHaveLength(0);
    expect(await world.database.select().from(mapEntities)).toHaveLength(300);
    expect(await world.database.select().from(taskDraftRevisions)).toHaveLength(1);
  });

  it("rejects an outdated task revision before writing the map", async () => {
    world = await setupAcceptance();
    await expect(accept(world, { expectedVersion: 6 })).rejects.toMatchObject({ reason: "revision_conflict" });
    expect(await world.database.select().from(mapEntities)).toHaveLength(1);
  });
});

async function setupAcceptance(options: { parentRemoved?: boolean; fillMap?: boolean } = {}) {
  const setup = await taskFixture();
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id, revisionNumber: 1 }).returning();
  const proposalId = setup.proposalId;
  const [parent] = await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "Pai", removedAt: options.parentRemoved ? new Date() : null }).returning();
  if (options.fillMap) await setup.database.insert(mapEntities).values(Array.from({ length: 299 }, (_, index) => ({ mapId: map!.id, type: "backend" as const, name: `Entidade ${index}` })));
  const proposed = { kind: "new_entity", proposalId, intent: "Criar a fila", name: "Fila", type: "queue", parentId: options.parentRemoved ? parent!.id : null, technology: null, responsibility: null } as const;
  await seedTask(setup, { canonicalDraft: { ...draft, mapTargets: [proposed] } });
  if (options.parentRemoved) await setup.database.update(mapEntities).set({ removedAt: new Date() }).where(eq(mapEntities.id, parent!.id));
  return { ...setup, acceptance: new DrizzleMapEntityAcceptanceDao(setup.database, () => new Date("2026-12-31T12:00:00.000Z")) };
}

function accept(setup: Awaited<ReturnType<typeof setupAcceptance>>, input: { expectedVersion?: number } = {}) {
  return setup.acceptance.accept({ projectId: setup.project.id, taskId: setup.taskId, actorUserId: setup.ownerId, requestKey: "00000000-0000-4000-8000-000000000071", expectedVersion: input.expectedVersion ?? 7, baseRevisionId: setup.revisionId, proposalId: setup.proposalId });
}
