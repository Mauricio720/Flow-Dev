import { describe, expect, it } from "vitest";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { mapChatRequests } from "../src/infra/database/schema";
import { applicationMapWorld } from "./application-map-support";

describe("application map worker claims", () => {
  it("V-05f reclaims an expired first lease with a higher fence and second attempt", async () => {
    const world = await applicationMapWorld();
    let now = new Date("2026-12-30T12:00:00.000Z");
    const worker = new DrizzleMapChatWorkerDao(world.state.database, () => now);
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "lease-one", message: "Criar fila", levelId: null, selected: null });
    const first = await worker.claim("host-ana");
    now = new Date(now.getTime() + 60_001);
    const resumed = await worker.claim("host-ana");
    expect(first).toMatchObject({ attempts: 1, fence: 1, message: "Criar fila" });
    expect(resumed).toMatchObject({ requestId: first?.requestId, attempts: 2, fence: 2 });
  });

  it("V-05g fails after the second expired lease and cannot claim it again", async () => {
    const world = await applicationMapWorld();
    let now = new Date("2026-12-30T12:00:00.000Z");
    const worker = new DrizzleMapChatWorkerDao(world.state.database, () => now);
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "lease-two", message: "Criar worker", levelId: null, selected: null });
    await worker.claim("host-ana");
    now = new Date(now.getTime() + 60_001);
    const second = await worker.claim("host-ana");
    now = new Date(now.getTime() + 60_001);
    expect(await worker.sweep()).toBe(1);
    expect(await worker.claim("host-ana")).toBeNull();
    const [row] = await world.state.database.select().from(mapChatRequests);
    expect(row).toMatchObject({ id: second?.requestId, state: "failed", reason: "interrupted", attempts: 2 });
  });

  it("V-05h rejects settlement from a claim whose fence was replaced", async () => {
    const world = await applicationMapWorld();
    let now = new Date("2026-12-30T12:00:00.000Z");
    const worker = new DrizzleMapChatWorkerDao(world.state.database, () => now);
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "fence-one", message: "Criar serviço", levelId: null, selected: null });
    const old = await worker.claim("host-ana");
    now = new Date(now.getTime() + 60_001);
    const current = await worker.claim("host-ana");
    expect(current?.fence).toBe(2);
    expect(await worker.fail(old!, "provider_failed")).toBe(false);
    expect(await worker.heartbeat(current!)).toBe(true);
  });

  it("V-05i claims only one request per host until the current one ends", async () => {
    const world = await applicationMapWorld();
    const worker = new DrizzleMapChatWorkerDao(world.state.database, () => new Date("2026-12-30T12:00:00.000Z"));
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "queue-one", message: "Primeiro", levelId: null, selected: null });
    await world.service.send(world.admin, { projectId: world.project.id, requestKey: "queue-two", message: "Segundo", levelId: null, selected: null });
    const first = await worker.claim("host-ana");
    expect(first?.message).toBe("Primeiro");
    expect(await worker.claim("host-ana")).toBeNull();
    expect(await worker.fail(first!, "provider_failed")).toBe(true);
    expect((await worker.claim("host-ana"))?.message).toBe("Segundo");
  });
});
