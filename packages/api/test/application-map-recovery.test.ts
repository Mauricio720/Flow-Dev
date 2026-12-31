import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { MapChatWorker } from "../src/controllers/mapChatWorker";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { RepositoryArchivedError } from "../src/application/github/repositoryErrors";
import { LocalMapAgentGateway } from "../src/infra/application-map/localMapAgentGateway";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapPromptDao } from "../src/infra/database/dao/application-map/drizzleMapPromptDao";
import { DrizzleMapReadDao } from "../src/infra/database/dao/application-map/drizzleMapReadDao";
import { mapChatRequests, mapEntities, projectMaps } from "../src/infra/database/schema";
import { applicationMapWorld } from "./application-map-support";
import { MapProviderRunner } from "./application-map-worker-support";

const CHOICE = { provider: "codex" as const, model: "gpt", effort: "medium" as const };
type World = Awaited<ReturnType<typeof applicationMapWorld>>;

function send(world: World, requestKey: string) {
  return world.service.send(world.ana, { projectId: world.project.id, requestKey, message: "Crie API", levelId: null, selected: null });
}

function worker(world: World, gateway: unknown) {
  const changes = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) });
  return new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(world.state.database), gateway: gateway as never, changes, agents: { resolve: async () => ({ choice: CHOICE, available: true }) } as never, hostId: "host-ana" });
}

describe("application map recovery", () => {
  it("keeps the agent of a failed request and processes it when the person tries again", async () => {
    const world = await applicationMapWorld();
    const request = await send(world, "first");
    await worker(world, { run: async () => { throw new Error("agent_signed_out"); } }).tick();
    const read = () => new DrizzleMapReadDao(world.state.database).chat({ projectId: world.project.id, userId: world.ana.userId, currentHostId: "host-ana", now: new Date() });
    expect((await read()).requests).toMatchObject([{ id: request.requestId, state: "failed", reason: "agent_signed_out", provider: "codex", result: null }]);
    const retried = await world.service.retry(world.ana, { projectId: world.project.id, requestId: request.requestId, requestKey: "again" });
    const runner = new MapProviderRunner({ kind: "answer", message: "Tudo certo.", operations: [] });
    await worker(world, new LocalMapAgentGateway(new DrizzleMapPromptDao(world.state.database), runner)).tick();
    expect((await read()).requests.find((item) => item.id === retried.requestId)).toMatchObject({ state: "done", result: { applied: [], refused: [] } });
    expect(runner.requests[0]?.prompt).toContain("Crie API");
  });

  it("V-04c stores and confirms the new removal list when the shown one is out of date", async () => {
    const world = await applicationMapWorld();
    const request = await send(world, "remove");
    const [map] = await world.state.database.select().from(projectMaps);
    const [parent] = await world.state.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "Backend" }).returning();
    await world.state.database.update(mapChatRequests).set({ state: "done", removal: { entityId: parent!.id, entityIds: [parent!.id] }, removalState: "pending" }).where(eq(mapChatRequests.id, request.requestId));
    await world.state.database.insert(mapEntities).values({ mapId: map!.id, parentId: parent!.id, type: "worker", name: "Worker" });
    const dao = new DrizzleMapDao(world.state.database);
    const outcome = await dao.confirmRemoval({ actorId: world.ana.userId, projectId: world.project.id, requestId: request.requestId, listHash: "stale", now: new Date() });
    expect(outcome.changed).toBe(true);
    const [stored] = await world.state.database.select().from(mapChatRequests);
    expect(stored?.removal).toMatchObject({ entityIds: [parent!.id], listHash: outcome.changed ? outcome.removal.listHash : "", items: [{}, {}] });
    expect(stored?.removalState).toBe("pending");
    expect((await world.state.database.select().from(mapEntities)).every((item) => item.removedAt === null)).toBe(true);
    if (!outcome.changed) throw new Error("Expected an updated removal list");
    await expect(dao.confirmRemoval({ actorId: world.ana.userId, projectId: world.project.id, requestId: request.requestId, listHash: outcome.removal.listHash, now: new Date() })).resolves.toMatchObject({ changed: false, revisions: [1, 2] });
    expect((await world.state.database.select().from(mapEntities)).every((item) => item.removedAt !== null)).toBe(true);
  });

  it("refuses to try again while the repository is archived", async () => {
    const world = await applicationMapWorld();
    const request = await send(world, "archived");
    await world.state.database.update(mapChatRequests).set({ state: "failed", reason: "provider_failed" });
    const access = { requireRead: async () => ({}), requireWrite: async () => { throw new RepositoryArchivedError(); } };
    const service = new MapChatService(world.dao, access, () => "host-ana");
    await expect(service.retry(world.ana, { projectId: world.project.id, requestId: request.requestId, requestKey: "no" })).rejects.toBeInstanceOf(RepositoryArchivedError);
    expect(await world.state.database.select().from(mapChatRequests)).toHaveLength(1);
  });
});
