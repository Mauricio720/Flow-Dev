import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { MapLinkService } from "../src/application/services/map-links/mapLinkService";
import { DrizzleMapChatDao } from "../src/infra/database/dao/application-map/drizzleMapChatDao";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapLinkDao } from "../src/infra/database/dao/map-links/mapLinkWriter";
import { DrizzleTaskDao } from "../src/infra/database/dao/tasks/drizzleTaskDao";
import { mapEntities, projectMaps, tasks } from "../src/infra/database/schema";
import { closeMapCycle, mapCycleWorld } from "./map-cycle-support";
import { whileTheMapIsLocked } from "./map-lock-support";

afterEach(closeMapCycle);

type World = Awaited<ReturnType<typeof mapCycleWorld>>;

async function chatRequest(world: World) {
  const { database, ownerId, project } = world.setup;
  const access = { requireRead: async () => ({}), requireWrite: async () => ({}) } as never;
  await new MapChatService(new DrizzleMapChatDao(database), access, () => "host").send({ userId: ownerId }, { projectId: project.id, requestKey: "chat", message: "Renomeie", levelId: null, selected: null });
  return (await new DrizzleMapChatWorkerDao(database).claim("host"))!;
}

describe("map reconciliation next to other writers", () => {
  it("V-09q concludes while the chat writes the map and a link is edited, without deadlock", async () => {
    const world = await mapCycleWorld();
    await world.tick();
    await world.answer({ API: "Go", Banco: "Postgres", Worker: "Node" });
    for (const name of ["API", "Banco", "Worker"]) await world.decide(name, "accepted");
    await world.setup.database.update(tasks).set({ status: "published" }).where(eq(tasks.id, world.setup.taskId));
    const claim = await chatRequest(world);
    const apiId = (await world.entity("API")).id;
    const [extra] = await world.setup.database.insert(mapEntities).values({ mapId: (await world.entity("API")).mapId, type: "queue", name: "Fila" }).returning();
    const links = new MapLinkService(new DrizzleMapLinkDao(world.setup.database), new DrizzleTaskDao(world.setup.database));
    const results = await whileTheMapIsLocked(world.setup, [
      () => world.conclude(),
      () => new DrizzleMapDao(world.setup.database).apply({ claim, choice: { provider: "claude", model: "sonnet", effort: "medium" }, references: [{ alias: "e1", kind: "entity", id: extra!.id, version: 1 }], operations: [{ op: "update_entity", target: "e1", set: { name: "Fila nova" }, clear: [] }], message: "Renomeei", now: new Date() }),
      () => links.update({ projectId: world.setup.project.id, taskId: world.setup.taskId, actorUserId: world.setup.ownerId, linkId: world.linkOf("API").id, expectedVersion: 1, target: { kind: "entity", itemId: apiId, operation: "change", intent: "Outra intenção" } }),
    ]);
    expect(results.map((result) => result.status)).toEqual(["fulfilled", "fulfilled", "fulfilled"]);
    expect((await world.entity("Fila nova")).name).toBe("Fila nova");
    expect((await world.setup.database.select().from(projectMaps))[0]!.revisionNumber).toBe(7);
  });
});
