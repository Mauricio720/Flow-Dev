import { describe, expect, it } from "vitest";
import { mapChatRequests, mapEntities } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { RepositoryArchivedError, RepositoryRateLimitedError, RepositoryUnavailableError } from "../src/application/github/repositoryErrors";
import { MapChatWorker } from "../src/controllers/mapChatWorker";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { applicationMapWorld } from "./application-map-support";

describe("application map write access", () => {
  it("V-03f leaves the map unchanged when write access is lost", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "access", message: "Crie API", levelId: null, selected: null });
    const claim = await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana");
    const service = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => { throw new Error("access_lost"); } });
    await expect(service.apply({ claim: claim!, references: [], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Criei API", operations: [] } })).rejects.toThrow("access_lost");
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
    expect((await world.state.database.select().from(mapChatRequests))[0]?.state).toBe("running");
  });
  it.each([new RepositoryUnavailableError("conteúdo privado"), new RepositoryRateLimitedError(10)])("M-2 retries GitHub unavailability without changing the map", async (error) => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "github-failure", message: "Crie API", levelId: null, selected: null });
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const changes = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => { throw error; } });
    const worker = new MapChatWorker({ claims, changes, gateway: { run: async () => ({ output: { kind: "changes", message: "Feito", operations: [] }, references: [], contextBytes: 0 }) } as never, agents: { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never, hostId: "host-ana" });
    await worker.tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "queued", attempts: 1 });
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
    await worker.tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "failed", reason: "provider_failed", attempts: 2 });
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });

  it("M-2 keeps archived repositories distinct from temporary failures", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "archived", message: "API", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana"))!;
    const changes = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => { throw new RepositoryArchivedError(); } });
    await expect(changes.apply({ claim, references: [], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output: { kind: "changes", message: "Feito", operations: [] } })).rejects.toThrow("repository_archived");
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });


  it.each([
    ["V-03f", new Error("forbidden"), "access_lost"],
    ["V-03g", new RepositoryArchivedError(), "repository_archived"],
  ])("%s fails the request without writing when access changes", async (_id, error, reason) => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: reason, message: "Crie API", levelId: null, selected: null });
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const changes = new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => { throw error; } });
    const gateway = { run: async () => ({ output: { kind: "changes", message: "Feito", operations: [{ op: "create_entity", ref: "api", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] } }] }, references: [], contextBytes: 0 }) };
    const agents = { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) };
    await new MapChatWorker({ claims, changes, gateway: gateway as never, agents: agents as never, hostId: "host-ana" }).tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "failed", reason });
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });
});
