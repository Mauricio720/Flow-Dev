import { describe, expect, it } from "vitest";
import { applicationMapWorld, otherRepository } from "./application-map-support";
import { mapChatMessages, mapChatRequests, projectMaps, users } from "../src/infra/database/schema";

describe("application map chat submission", () => {
  it("V-05a deduplicates concurrent submissions by request key and persists context", async () => {
    const world = await applicationMapWorld();
    const input = { projectId: world.project.id, requestKey: "request-one", message: "  Crie uma API  ", levelId: "level-1", selected: { kind: "entity" as const, id: "entity-1" } };
    const [first, duplicate] = await Promise.all([world.service.send(world.ana, input), world.service.send(world.ana, input)]);
    expect(first.requestId).toBe(duplicate.requestId);
    expect(first.message).toBe("Crie uma API");
    expect(first.context).toEqual({ levelId: "level-1", selected: { kind: "entity", id: "entity-1" } });
    expect(await world.state.database.select().from(projectMaps)).toHaveLength(1);
    expect(await world.state.database.select().from(mapChatRequests)).toHaveLength(1);
    expect(await world.state.database.select().from(mapChatMessages)).toMatchObject([{ content: "Crie uma API", role: "user", sequence: 1 }]);
  });

  it("V-05b rejects another message while a request is active without recording it", async () => {
    const world = await applicationMapWorld();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "request-one", message: "Primeiro", levelId: null, selected: null });
    await expect(world.service.send(world.ana, { projectId: world.project.id, requestKey: "request-two", message: "Segundo", levelId: null, selected: null })).rejects.toMatchObject({ reason: "request_active" });
    expect((await world.state.database.select().from(mapChatMessages)).map((message) => message.content)).toEqual(["Primeiro"]);
  });

  it("V-05c scopes active requests by user and project", async () => {
    const world = await applicationMapWorld();
    const secondProject = await world.state.project(otherRepository(), "Second");
    const bruno = await world.state.database.insert(users).values({ name: "Bruno", email: "bruno-map@test.invalid" }).returning();
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "ana-one", message: "A", levelId: null, selected: null });
    await world.service.send({ userId: bruno[0]!.id }, { projectId: world.project.id, requestKey: "bruno-one", message: "B", levelId: null, selected: null });
    const second = await world.service.send(world.ana, { projectId: secondProject.id, requestKey: "ana-two", message: "C", levelId: null, selected: null });
    expect(second.projectId).toBe(secondProject.id);
    expect(await world.state.database.select().from(mapChatRequests)).toHaveLength(3);
  });
});
