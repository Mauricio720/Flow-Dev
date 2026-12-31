import { describe, expect, it } from "vitest";
import { mapChatMessages, mapChatRequests, mapConnections, mapEntities } from "../src/infra/database/schema";
import { connectOp } from "./application-map-case-support";
import { changes, consultProject, readEntity, readFile, readingWorld, startReading } from "./project-reading-support";

const DEPTH_REASON = "A leitura inicial vai até o primeiro nível interno do mapa.";
const numbered = (count: number) => Array.from({ length: count }, (_, index) => readEntity(`Parte ${index + 1}`));

async function finishedReading(input: Parameters<typeof readingWorld>[0]) {
  const context = await readingWorld(input);
  await startReading(context.world);
  await context.worker.tick();
  const { database } = context.world.state;
  const entities = await database.select().from(mapEntities);
  const connections = await database.select().from(mapConnections);
  const [request] = await database.select().from(mapChatRequests);
  return { ...context, database, entities, connections, request: request!, result: request!.result as { applied: { label: string }[]; refused: { label: string; reason: string }[] } };
}

describe("map built from the project", () => {
  it("CA-03 saves the main level, the connections and one nested level, refusing the second", async () => {
    const operations = [readEntity("Rota", { parent: "Módulo" }), readEntity("Módulo", { parent: "API" }), connectOp("Web", "API", "calls"), readEntity("API"), readEntity("Web")];
    const { entities, connections, result, request } = await finishedReading({ answer: () => changes(operations) });
    const api = entities.find((entity) => entity.name === "API")!;
    expect(entities.map((entity) => [entity.name, entity.parentId]).sort()).toEqual([["API", null], ["Módulo", api.id], ["Web", null]]);
    expect(connections).toMatchObject([{ targetId: api.id, type: "calls" }]);
    expect(request.state).toBe("done");
    expect(result.refused).toEqual([{ label: "Rota", reason: DEPTH_REASON }]);
  });

  it("CA-04 marks as identified only what points to a file of the commit", async () => {
    const operations = [readEntity("API", { path: "src/api/server.ts" }), readEntity("Fila", { path: "src/fila-inventada.ts" }), readEntity("Web")];
    const { entities } = await finishedReading({ answer: () => changes(operations) });
    const found = Object.fromEntries(entities.map((entity) => [entity.name, [entity.state, entity.codeRefs]]));
    expect(found).toEqual({ API: ["identified", [{ path: "src/api/server.ts", symbol: null }]], Fila: ["inferred", []], Web: ["inferred", []] });
  });

  it("CA-06 accepts more than 60 changes", async () => {
    const { entities, request } = await finishedReading({ answer: () => changes(numbered(75)) });
    expect(request.state).toBe("done");
    expect(entities).toHaveLength(75);
  });

  it("CA-06 keeps the limit of 600 connections", async () => {
    const pairs = numbered(299).slice(1).flatMap((entity) => [connectOp("Parte 1", entity.ref, "calls"), connectOp("Parte 1", entity.ref, "reads"), connectOp("Parte 1", entity.ref, "writes")]);
    const { entities, connections, result } = await finishedReading({ answer: () => changes([...numbered(299), ...pairs.slice(0, 601)]) });
    expect([entities.length, connections.length, result.refused.length]).toEqual([299, 600, 1]);
  });

  it("CA-06 keeps the limit of 300 entities", async () => {
    const { entities, result } = await finishedReading({ answer: () => changes(numbered(301)) });
    expect(entities).toHaveLength(300);
    expect(result.refused).toMatchObject([{ label: "Parte 301" }]);
  });

  it("CA-06 keeps an ordinary request limited to 60 changes", async () => {
    const { world, caller, worker } = await readingWorld({ answer: () => changes(numbered(61)) });
    await caller.send({ projectId: world.project.id, requestKey: "comum", message: "Crie tudo", levelId: null, selected: null });
    await worker.tick();
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "failed", reason: "invalid_output" }]);
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });

  it("CA-08 ends with a notice, without the agent, when the repository has no application code", async () => {
    const { database, entities, request, requests } = await finishedReading({ files: { "README.md": "# Novo", "package.json": "{}", "eslint.config.mjs": "" } });
    expect(requests).toEqual([]);
    expect(entities).toEqual([]);
    expect(request.state).toBe("done");
    expect((await database.select().from(mapChatMessages)).find((message) => message.role === "assistant")?.content).toMatch(/ainda não tem código de aplicação/);
  });

  it("CA-04 accepts a reference confirmed by a consulted file", async () => {
    const { entities } = await finishedReading({ answer: (request) => consultProject(request, async (client) => { await readFile(client, "src/web/page.tsx"); return changes([readEntity("Web", { path: "src/web/page.tsx" })]); }) });
    expect(entities).toMatchObject([{ state: "identified" }]);
  });
});
