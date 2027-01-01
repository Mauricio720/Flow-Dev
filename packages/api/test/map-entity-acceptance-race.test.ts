import { afterEach, describe, expect, it } from "vitest";
import { mapEntities, projectMaps } from "../src/infra/database/schema";
import { DrizzleMapEntityAcceptanceDao } from "../src/infra/database/dao/map-links/drizzleMapEntityAcceptanceDao";
import { closeTaskFixture, draft, seedTask, taskFixture } from "./task-api-support";

let world: Awaited<ReturnType<typeof taskFixture>> | undefined;
afterEach(async () => { if (world) await closeTaskFixture(); world = undefined; });

describe("concurrent proposed map entity acceptance", () => {
  it("serializes different request keys so only one acceptance creates the entity", async () => {
    world = await taskFixture();
    const [map] = await world.database.insert(projectMaps).values({ projectId: world.project.id, revisionNumber: 1 }).returning();
    const proposal = { kind: "new_entity", proposalId: world.proposalId, intent: "Criar fila", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null };
    await seedTask(world, { canonicalDraft: { ...draft, mapTargets: [proposal] } });
    const dao = new DrizzleMapEntityAcceptanceDao(world.database);
    const results = await Promise.allSettled([accept(dao, world, "00000000-0000-4000-8000-000000000071"), accept(dao, world, "00000000-0000-4000-8000-000000000072")]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toMatchObject([{ reason: { reason: "revision_conflict" } }]);
    expect(await world.database.select().from(mapEntities)).toHaveLength(1);
    expect((await world.database.select().from(projectMaps)).find((item) => item.id === map!.id)?.revisionNumber).toBe(2);
  });
});

function accept(dao: DrizzleMapEntityAcceptanceDao, setup: NonNullable<typeof world>, requestKey: string) {
  return dao.accept({ projectId: setup.project.id, taskId: setup.taskId, actorUserId: setup.ownerId, requestKey, expectedVersion: 7, baseRevisionId: setup.revisionId, proposalId: setup.proposalId });
}
