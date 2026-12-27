import { afterEach, describe, expect, it } from "vitest";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";
import { contentOf } from "./comprehension-knowledge-support";
import { agentHome, answer, cleanAgentHomes, textWorker } from "./comprehension-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, requestsOf, saveSpec, specInput, specStages } from "./work-document-support";

afterEach(async () => { await closeTaskFixture(); await cleanAgentHomes(); });

const OLD_STATEMENT = "Rode do jeito antigo.";
const NEW_STATEMENT = "Rode os testes.";
const INVALID = { reading: [answer({ units: [] })], composing: [] };

async function oldDocument(scenario: { claude?: unknown } = { claude: specStages(NEW_STATEMENT) }) {
  const world = await documentWorld();
  const input = specInput(world, (await saveSpec(world)).artifactId);
  await world.service.ensure(world.owner, input);
  const report = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {}, uncoveredRules: [], doubtfulForce: [], discardedModules: [], unansweredQuestions: [] };
  await world.database.update(comprehensionExperiences).set({ content: contentOf(OLD_STATEMENT), report, contractVersion: 2, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() });
  await world.database.update(comprehensionRequests).set({ state: "ready", finishedAt: new Date() });
  return { world, input, worker: textWorker(world as never, await agentHome(scenario)) };
}

const withStatement = (statement: string) => ({ experience: { content: { units: [{ statement }] } } });

describe("experience in the old format", () => {
  it("CA-12 opens whole, is identified as old and does not spend anything by itself", async () => {
    const { world, input } = await oldDocument();
    expect(await world.service.view(world.reader, input)).toMatchObject({ state: "ready", oldFormat: true, request: null, ...withStatement(OLD_STATEMENT) });
    expect(await world.service.ensure(world.reader, input)).toBeNull();
    expect(await requestsOf(world)).toHaveLength(1);
  });

  it("CA-13 lets a reader ask for the new format, refuses a stranger and joins simultaneous requests", async () => {
    const { world, input } = await oldDocument();
    await expect(world.service.generate(world.stranger, input)).rejects.toThrow();
    expect(await requestsOf(world)).toHaveLength(1);
    const [first, second] = await Promise.all([world.service.generate(world.reader, input), world.service.generate(world.owner, input)]);
    expect(first).toMatchObject({ state: "queued" });
    expect(second.id).toBe(first.id);
    expect(await requestsOf(world)).toHaveLength(2);
  });

  it("CA-14 CA-15 keeps the old one during the generation, replaces it when ready and does not generate again", async () => {
    const { world, input, worker } = await oldDocument();
    await world.service.generate(world.reader, input);
    expect(await world.service.view(world.reader, input)).toMatchObject({ request: { state: "queued" }, ...withStatement(OLD_STATEMENT) });
    await worker.tick();
    const view = await world.service.view(world.reader, input);
    expect(view).toMatchObject({ state: "ready", oldFormat: false, request: null, ...withStatement(NEW_STATEMENT) });
    expect(view.experience!.content!.steps!.map(({ label }) => label)).toEqual(["Objetivo", "O que muda", "Como fica", "Regras", "O que depende de você", "Cobertura"]);
    expect(await world.service.generate(world.reader, input)).toMatchObject({ state: "ready" });
    expect(await requestsOf(world)).toHaveLength(2);
  });

  it("CA-14 keeps the old one with the reason when the generation fails and accepts another try", async () => {
    const { world, input, worker } = await oldDocument({ claude: INVALID });
    await world.service.generate(world.reader, input);
    await worker.tick();
    await worker.tick();
    expect(await world.service.view(world.reader, input)).toMatchObject({ oldFormat: true, request: { state: "failed" }, ...withStatement(OLD_STATEMENT) });
    expect(await world.service.generate(world.reader, input)).toMatchObject({ state: "queued" });
  });
});
