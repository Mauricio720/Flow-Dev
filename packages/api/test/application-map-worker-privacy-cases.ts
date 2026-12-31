import { expect, it, vi } from "vitest";
import { mapChatRequests, mapEntities } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { DrizzleMapPromptDao } from "../src/infra/database/dao/application-map/drizzleMapPromptDao";
import { LocalMapAgentGateway } from "../src/infra/application-map/localMapAgentGateway";
import { MapChatWorker } from "../src/controllers/mapChatWorker";
import { applicationMapWorld } from "./application-map-support";
import { MapProviderRunner } from "./application-map-worker-support";

const agents = { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never;

it("B-5 persists only provider_failed and keeps unexpected private error text out of logs", async () => {
  const world = await applicationMapWorld("host-ana");
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "private", message: "segredo da conversa", levelId: null, selected: null });
  const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
  const worker = new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(world.state.database), gateway: { run: async () => { throw new Error("query com segredo da conversa"); } } as never, changes: {} as never, agents, hostId: "host-ana" });
  try {
    await worker.tick(); await worker.tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "failed", reason: "provider_failed" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("segredo da conversa");
    expect(JSON.stringify(log.mock.calls)).toContain("provider_failed");
    expect(JSON.parse(String(log.mock.calls[1]![0]))).toMatchObject({ provider: "claude", model: "sonnet", effort: "medium", reason: "provider_failed" });
  } finally { log.mockRestore(); }
});

it.each(["", "A".repeat(4_001)])("B-5 rejects invalid assistant message length %i without writing the map", async (message) => {
  const world = await applicationMapWorld("host-ana");
  await world.service.send(world.ana, { projectId: world.project.id, requestKey: "invalid-length", message: "Crie API", levelId: null, selected: null });
  const gateway = new LocalMapAgentGateway(new DrizzleMapPromptDao(world.state.database), new MapProviderRunner({ kind: "changes", message, operations: [{ op: "create_entity", ref: "new", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] } }] }));
  const worker = new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(world.state.database), gateway, changes: {} as never, agents, hostId: "host-ana" });
  await worker.tick();
  expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "failed", reason: "invalid_output" });
  expect(await world.state.database.select().from(mapEntities)).toEqual([]);
});
