import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { hasActiveMapClaim } from "../src/infra/database/dao/application-map/mapChatClaimGuard";
import { DrizzleMapReadDao } from "../src/infra/database/dao/application-map/drizzleMapReadDao";
import { mapChatMessages, mapChatRequests } from "../src/infra/database/schema";
import { applicationMapWorld } from "./application-map-support";

type World = Awaited<ReturnType<typeof applicationMapWorld>>;

async function conversation(world: World) {
  const read = await new DrizzleMapReadDao(world.state.database).chat({ projectId: world.project.id, userId: world.ana.userId, currentHostId: "host-ana", now: new Date() });
  return read.messages.map((message) => message.content);
}

describe("application map request actions", () => {
  it("V-05d cancels a queued request so no worker can claim it", async () => {
    const world = await applicationMapWorld();
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "cancel-queued", message: "Criar API", levelId: null, selected: null });
    expect((await world.service.cancel(world.ana, { projectId: world.project.id, requestId: request.requestId })).state).toBe("cancelled");
    expect(await new DrizzleMapChatWorkerDao(world.state.database).claim("host-ana")).toBeNull();
  });

  it("V-05e cancels a running request so heartbeat and the active-claim guard reject its fence", async () => {
    const world = await applicationMapWorld();
    const worker = new DrizzleMapChatWorkerDao(world.state.database);
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "cancel-running", message: "Criar fila", levelId: null, selected: null });
    const claim = await worker.claim("host-ana");
    await world.service.cancel(world.ana, { projectId: world.project.id, requestId: request.requestId });
    expect(await worker.heartbeat(claim!)).toBe(false);
    expect(await world.state.database.transaction((tx) => hasActiveMapClaim(tx, claim!, new Date()))).toBe(false);
  });

  it("V-05k retries a failed request with its original message and context, but not a completed request", async () => {
    const world = await applicationMapWorld();
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "retry-source", message: "Adicionar worker", levelId: "backend", selected: { kind: "entity", id: "backend-1" } });
    const worker = new DrizzleMapChatWorkerDao(world.state.database);
    const claim = await worker.claim("host-ana");
    await worker.fail(claim!, "provider_failed");
    const retried = await world.service.retry(world.ana, { projectId: world.project.id, requestId: request.requestId, requestKey: "retry-next" });
    expect(retried.requestId).not.toBe(request.requestId);
    expect(retried).toMatchObject({ message: "Adicionar worker", context: { levelId: "backend", selected: { kind: "entity", id: "backend-1" } }, state: "queued", hostId: "host-ana" });
    expect(await world.state.database.select().from(mapChatMessages)).toHaveLength(1);
    await world.state.database.update(mapChatRequests).set({ state: "done" }).where(eq(mapChatRequests.id, retried.requestId));
    await expect(world.service.retry(world.ana, { projectId: world.project.id, requestId: retried.requestId, requestKey: "retry-done" })).rejects.toMatchObject({ reason: "request_not_retryable" });
  });

  it("V-04d discards a pending removal and records the system message without changing entities", async () => {
    const world = await applicationMapWorld();
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "remove-source", message: "Remova API", levelId: null, selected: null });
    await world.state.database.update(mapChatRequests).set({ state: "done", removal: { items: ["api"] }, removalState: "pending" }).where(eq(mapChatRequests.id, request.requestId));
    await world.service.discardRemoval(world.ana, { projectId: world.project.id, requestId: request.requestId });
    expect((await world.state.database.select().from(mapChatRequests))[0]?.state).toBe("done");
    expect(await conversation(world)).toEqual(["Remova API", "Remoção descartada"]);
    expect(await world.state.database.select().from(mapChatMessages)).toHaveLength(2);
  });

  it("V-04e discards a pending removal before recording the next message", async () => {
    const world = await applicationMapWorld();
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "remove-pending", message: "Remova worker", levelId: null, selected: null });
    await world.state.database.update(mapChatRequests).set({ state: "done", removalState: "pending" }).where(eq(mapChatRequests.id, request.requestId));
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "new-message", message: "Crie outro worker", levelId: null, selected: null });
    expect(await conversation(world)).toEqual(["Remova worker", "Remoção descartada", "Crie outro worker"]);
  });
});
