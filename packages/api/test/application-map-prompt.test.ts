import { describe, expect, it } from "vitest";
import { mapChatMessages, mapChatRequests, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { buildMapPrompt } from "../src/infra/application-map/mapPrompt";
import { DrizzleMapPromptDao } from "../src/infra/database/dao/application-map/drizzleMapPromptDao";
import { applicationMapWorld } from "./application-map-support";

describe("application map prompt context", () => {
  it("V-07f returns the full index and bounded recent context for the request owner", async () => {
    const world = await applicationMapWorld();
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "prompt", message: "Contexto", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const [stored] = await world.state.database.select().from(mapChatRequests);
    const base = new Date("2026-12-30T12:00:00.000Z");
    await world.state.database.insert(mapEntities).values(Array.from({ length: 55 }, (_, index) => ({ mapId: map!.id, type: "backend", name: `Entity ${index}`, removedAt: new Date(base.getTime() - index), version: 1 })));
    await world.state.database.insert(mapChatMessages).values(Array.from({ length: 25 }, (_, index) => ({ mapId: map!.id, userId: world.state.member.id, sequence: index + 2, role: "user", content: `message-${index}`, requestId: request.requestId })));
    await world.state.database.insert(mapRevisions).values(Array.from({ length: 35 }, (_, index) => ({ mapId: map!.id, number: index + 1, itemKind: "entity", itemId: crypto.randomUUID(), action: "created", authorUserId: world.state.member.id, requestId: stored!.id })));
    const data = await new DrizzleMapPromptDao(world.state.database).read(world.project.id, world.state.member.id, request.requestId);
    expect(data?.snapshot.entities).toHaveLength(55);
    expect(data?.messages).toHaveLength(20);
    expect(data?.messages.at(-1)?.content).toBe("message-24");
    expect(data?.revisions).toHaveLength(30);
    expect(data?.removed).toHaveLength(50);
    const prompt = buildMapPrompt({ ...data!, references: [] });
    const payload = JSON.parse(prompt.prompt.split("<DADOS_DO_MAPA_E_CONVERSA>\n")[1]!.split("\n</DADOS_DO_MAPA_E_CONVERSA>")[0]!);
    expect(payload.removed[0]).toMatchObject({ alias: "r1", kind: "entity", name: "Entity 0", type: "backend" });
    expect(payload.mapIndex[0]).toMatchObject({ alias: "r1", kind: "entity", name: "Entity 0" });
  });
  it("V-07f uses exactly the database recent list when more than 50 timestamps tie", async () => {
    const world = await applicationMapWorld();
    const request = await world.service.send(world.ana, { projectId: world.project.id, requestKey: "prompt-ties", message: "Contexto", levelId: null, selected: null });
    const [map] = await world.state.database.select().from(projectMaps);
    const removedAt = new Date("2026-12-30T12:00:00.000Z");
    await world.state.database.insert(mapEntities).values(Array.from({ length: 55 }, (_, index) => ({ mapId: map!.id, type: "backend", name: `Nome ${String(index).padStart(2, "0")}`, removedAt })));
    const data = (await new DrizzleMapPromptDao(world.state.database).read(world.project.id, world.state.member.id, request.requestId))!;
    const prompt = buildMapPrompt({ ...data, references: [] });
    const expected = (data.removed as { id: string }[]).map((item) => item.id);
    const actual = prompt.references.filter((item) => item.kind === "entity" && item.alias.startsWith("r")).map((item) => item.id);
    expect(actual).toEqual(expected);
    expect(actual).toHaveLength(50);
  });

});
