import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mapChatRequests, projectMaps } from "../src/infra/database/schema";
import { createMapChangeService, createMapChatService, createMapQueryService } from "../src/infra/applicationMapComposition";
import { ApplicationMapController } from "../src/controllers/applicationMapController";
import { createApplicationMapRouter } from "../src/routers/applicationMap";
import { applicationMapWorld, otherRepository } from "./application-map-support";

const ACCESS = { requireWrite: async () => ({}) };
const MISSING = { reason: "request_not_found" };

describe("application map confirmation without a request", () => {
  it("answers request_not_found in a project without a map and creates none", async () => {
    const world = await applicationMapWorld();
    const { database } = world.state;
    const service = createMapChangeService(database, { repositories: ACCESS });
    const input = { projectId: world.project.id, requestId: randomUUID(), listHash: "hash" };
    await expect(service.confirmRemoval(world.ana, input)).rejects.toMatchObject(MISSING);
    const controller = new ApplicationMapController(createMapQueryService(database), createMapChatService(database), service);
    const caller = createApplicationMapRouter(controller).createCaller({ principal: world.ana, requestId: "missing-map" });
    await expect(caller.confirmRemoval(input)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await database.select().from(projectMaps)).toEqual([]);
  });

  it("answers request_not_found for unknown, foreign and other people's requests", async () => {
    const world = await applicationMapWorld();
    const { database } = world.state;
    const service = createMapChangeService(database, { repositories: ACCESS });
    const sent = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "pending", message: "Remova", levelId: null, selected: null });
    await database.update(mapChatRequests).set({ removalState: "pending" }).where(eq(mapChatRequests.id, sent.requestId));
    const second = await world.state.project(otherRepository(), "Beta");
    const attempts = [
      service.confirmRemoval(world.ana, { projectId: world.project.id, requestId: randomUUID(), listHash: "hash" }),
      service.confirmRemoval(world.ana, { projectId: second.id, requestId: sent.requestId, listHash: "hash" }),
      service.confirmRemoval(world.admin, { projectId: world.project.id, requestId: sent.requestId, listHash: "hash" }),
    ];
    for (const attempt of attempts) await expect(attempt).rejects.toMatchObject(MISSING);
    expect((await database.select().from(mapChatRequests))[0]?.removalState).toBe("pending");
  });
});
