import { describe, expect, it } from "vitest";
import { mapChatRequests, mapConnections, mapEntities } from "../src/infra/database/schema";
import { connectOp } from "./application-map-case-support";
import { cliRunner, fakeCliHome, PROVIDER_CHOICE, PROVIDERS, scenario, useChoice } from "./application-map-cli-support";
import { changes, readEntity, readingWorld, startReading } from "./project-reading-support";

const DEFAULT_OUTPUT_BYTES = 256 * 1024;
const ENTITIES = 300;
const CONNECTIONS = 600;
const RESPONSIBILITY = "Recebe os pedidos da loja, confere o estoque e avisa a expedição. ".repeat(6);

function fullMap() {
  const entities = Array.from({ length: ENTITIES }, (_, index) => {
    const entity = readEntity(`Parte ${index + 1}`);
    return { ...entity, fields: { ...entity.fields, responsibility: RESPONSIBILITY } };
  });
  const targets = entities.slice(1).flatMap(({ ref }) => [connectOp("Parte 1", ref, "calls"), connectOp("Parte 1", ref, "reads"), connectOp("Parte 1", ref, "writes")]);
  return changes([...entities, ...targets.slice(0, CONNECTIONS)]);
}

describe("project reading capacity", () => {
  it.each(PROVIDERS)("CA-06 saves a map at both limits through the %s process", async (provider) => {
    const answer = fullMap();
    expect(Buffer.byteLength(JSON.stringify(answer))).toBeGreaterThan(DEFAULT_OUTPUT_BYTES);
    const home = await fakeCliHome();
    await scenario(home, { [provider]: { mode: "answer", value: answer } });
    const { world, worker } = await readingWorld({ runner: cliRunner(home) });
    await useChoice(world, PROVIDER_CHOICE[provider]);
    await startReading(world);
    await worker.tick();
    const { database } = world.state;
    expect(await database.select().from(mapChatRequests)).toMatchObject([{ state: "done", reason: null }]);
    const entities = await database.select().from(mapEntities);
    expect(entities).toHaveLength(ENTITIES);
    expect(entities.every((entity) => entity.responsibility?.trim() === RESPONSIBILITY.trim())).toBe(true);
    expect(await database.select().from(mapConnections)).toHaveLength(CONNECTIONS);
  });

  it("CA-06 keeps an ordinary request under the common output limit", async () => {
    const home = await fakeCliHome();
    await scenario(home, { claude: { mode: "answer", value: { kind: "answer", message: "x".repeat(DEFAULT_OUTPUT_BYTES), operations: [] } } });
    const { world, worker, caller } = await readingWorld({ runner: cliRunner(home) });
    await useChoice(world, PROVIDER_CHOICE.claude);
    await caller.send({ projectId: world.project.id, requestKey: "comum", message: "Explique", levelId: null, selected: null });
    await worker.tick();
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "failed", reason: "invalid_output" }]);
  });
});
