import "./application-map-chat-owner-cases";
import "./application-map-stalled-cases";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mapChatMessages, mapChatRequests, projectMaps, users } from "../src/infra/database/schema";
import { DrizzleMapReadDao } from "../src/infra/database/dao/application-map/drizzleMapReadDao";
import { applicationMapWorld } from "./application-map-support";

describe("application map chat read", () => {
  it("V-08e scopes messages by person and V-06k names a remote worker", async () => {
    const world = await applicationMapWorld("host-local");
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "chat-read", message: "Minha conversa", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [bruno] = await world.state.database.insert(users).values({ name: "Bruno", email: "bruno-chat@test.invalid" }).returning();
    await world.state.database.insert(mapChatMessages).values({ mapId: map!.id, userId: bruno!.id, sequence: 1, role: "user", content: "Mensagem privada", requestId: request.requestId });
    await world.state.database.update(mapChatRequests).set({ state: "running", hostId: "remote-host", leaseUntil: new Date("2026-12-30T12:10:00.000Z") }).where(eq(mapChatRequests.id, request.requestId));
    const result = await new DrizzleMapReadDao(world.state.database).chat({ projectId: world.project.id, userId: world.state.member.id, currentHostId: "host-local", now: new Date("2026-12-30T12:00:00.000Z") });
    expect(result.messages).toMatchObject([{ content: "Minha conversa" }]);
    expect(result.active).toMatchObject({ state: "running", machine: "remote-host", stalledMachine: null });
  });
});
