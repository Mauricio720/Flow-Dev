import "./application-map-worker-cli-cases";
import "./application-map-worker-model-cases";
import "./application-map-worker-timeout-cases";
import "./application-map-worker-privacy-cases";
import { describe, expect, it, vi } from "vitest";
import { AgentRunError } from "../src/application/agents/localAgentRunner";
import { mapChatRequests, mapEntities } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { MapChatWorker } from "../src/controllers/mapChatWorker";
import { applicationMapWorld } from "./application-map-support";

describe("application map worker failures", () => {
  it("V-06b and V-06d settle each provider failure with its specific reason", async () => {
    const world = await applicationMapWorld("host-ana");
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const worker = (reason: string) => new MapChatWorker({ claims, gateway: { run: async () => { throw reason === "usage_limit" ? new AgentRunError("usage_limit") : new Error(reason); } } as never, changes: {} as never, agents: { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never, hostId: "host-ana" });
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "missing", message: "Crie API", levelId: null, selected: null });
    await worker("agent_missing").tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "failed", reason: "agent_missing" });
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "limit", message: "Crie API", levelId: null, selected: null });
    await worker("usage_limit").tick();
    expect((await world.state.database.select().from(mapChatRequests)).map(({ state, reason }) => [state, reason])).toEqual([["failed", "agent_missing"], ["failed", "usage_limit"]]);
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });
  it("B-6 continues polling after a claim error and processes the next request", async () => {
    const world = await applicationMapWorld("host-ana");
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "loop", message: "API", levelId: null, selected: null });
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const originalClaim = claims.claim.bind(claims);
    vi.spyOn(claims, "claim").mockRejectedValueOnce(new Error("conteúdo privado")).mockImplementation(originalClaim);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const stop = new AbortController();
    const worker = new MapChatWorker({ claims, gateway: { run: async () => ({ output: { kind: "answer", message: "feito", operations: [] }, references: [], contextBytes: 0 }) } as never, changes: { apply: async () => { stop.abort(); return "done"; } } as never, agents: { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never, hostId: "host-ana", pollMs: 0 });
    try {
      await worker.run(stop.signal);
      expect(claims.claim).toHaveBeenCalledTimes(2);
      expect(JSON.stringify(log.mock.calls)).not.toContain("conteúdo privado");
    } finally { log.mockRestore(); }
  });

  it.each(["rejected", "lost"])("B-6 aborts when heartbeat is %s without an unhandled rejection", async (failure) => {
    const world = await applicationMapWorld("host-ana");
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "heartbeat", message: "API", levelId: null, selected: null });
    const claims = new DrizzleMapChatWorkerDao(world.state.database);
    const heartbeat = vi.spyOn(claims, "heartbeat");
    if (failure === "rejected") heartbeat.mockRejectedValue(new Error("segredo"));
    else heartbeat.mockResolvedValue(false);
    let started!: () => void;
    const ready = new Promise<void>((resolve) => { started = resolve; });
    const apply = vi.fn();
    const worker = new MapChatWorker({ claims, gateway: { run: async (_claim: unknown, _choice: unknown, signal: AbortSignal) => { started(); await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true })); return { output: { kind: "answer", message: "feito", operations: [] }, references: [], contextBytes: 0 }; } } as never, changes: { apply } as never, agents: { resolve: async () => ({ choice: { provider: "claude", model: "sonnet", effort: "medium" }, available: true }) } as never, hostId: "host-ana" });
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    try {
      const work = worker.tick();
      await ready;
      await vi.advanceTimersByTimeAsync(5_000);
      await work;
      expect(claims.heartbeat).toHaveBeenCalledOnce();
      expect(apply).not.toHaveBeenCalled();
      expect((await world.state.database.select().from(mapChatRequests))[0]?.state).toBe("queued");
    } finally { vi.useRealTimers(); }
  });


  it("V-06e fails a request when the configured model is unavailable", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "invalid-model", message: "API", levelId: null, selected: null });
    const run = vi.fn();
    const worker = new MapChatWorker({ claims: new DrizzleMapChatWorkerDao(world.state.database), gateway: { run } as never, changes: {} as never, agents: { resolve: async () => ({ choice: { provider: "claude", model: "unknown", effort: "medium" }, available: false }) } as never, hostId: "host-ana" });
    await worker.tick();
    expect((await world.state.database.select().from(mapChatRequests))[0]).toMatchObject({ state: "failed", reason: "model_unavailable" });
    expect(run).not.toHaveBeenCalled();
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });
});
