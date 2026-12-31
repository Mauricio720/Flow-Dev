import { describe, expect, it } from "vitest";
import { mapChatMessages, mapChatRequests, mapEntities, mapRevisions } from "../src/infra/database/schema";
import { MapChangeService } from "../src/application/services/application-map/mapChangeService";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { DrizzleMapPromptDao } from "../src/infra/database/dao/application-map/drizzleMapPromptDao";
import { LocalMapAgentGateway } from "../src/infra/application-map/localMapAgentGateway";
import { MapChatWorker } from "../src/controllers/mapChatWorker";
import { applicationMapWorld } from "./application-map-support";
import { MapProviderRunner } from "./application-map-worker-support";

describe("application map worker output", () => {
  it.each([false, true])("V-07a V-07b records a question and ignores operations: %s", async (withOperations) => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "question", message: "Mapa", levelId: null, selected: null });
    const operation = { op: "create_entity", ref: "api", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] } };
    const runner = new MapProviderRunner({ kind: "question", message: "Qual API?", operations: withOperations ? [operation] : [] });
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const worker = new MapChatWorker({ claims, gateway: new LocalMapAgentGateway(new DrizzleMapPromptDao(world.state.database), runner), changes: new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) }), agents: { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never, hostId: "host-ana" });
    await worker.tick();
    expect((await world.state.database.select().from(mapChatMessages)).map((item) => item.content)).toEqual(["Mapa", "Qual API?"]);
    expect((await world.state.database.select().from(mapChatRequests))[0]?.state).toBe("done");
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
    expect(await world.state.database.select().from(mapRevisions)).toEqual([]);
  });

  it("V-07i lists applied and refused operations separately", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "partial", message: "Crie duas APIs", levelId: null, selected: null });
    const fields = { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] };
    const runner = new MapProviderRunner({ kind: "changes", message: "Criei duas APIs", operations: [{ op: "create_entity", ref: "ok", parent: null, fields }, { op: "create_entity", ref: "bad", parent: "missing", fields }] });
    const worker = new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(world.state.database), gateway: new LocalMapAgentGateway(new DrizzleMapPromptDao(world.state.database), runner), changes: new MapChangeService(new DrizzleMapDao(world.state.database), { requireWrite: async () => ({}) }), agents: { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never, hostId: "host-ana" });
    await worker.tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]?.result).toMatchObject({ applied: [{ label: "API" }], refused: [{ label: "API" }] });
    expect(await world.state.database.select().from(mapEntities)).toHaveLength(1);
    expect(await world.state.database.select().from(mapRevisions)).toHaveLength(1);
  });
});
