import { afterEach, describe, expect, it } from "vitest";
import { DrizzleAgentSettingsDao } from "../src/infra/database/dao/projects/drizzleAgentSettingsDao";
import { agentHome, answer, cleanAgentHomes, stageCalls, textWorker } from "./comprehension-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, requestsOf, saveSpec, specInput, specStages } from "./work-document-support";

afterEach(async () => { await closeTaskFixture(); await cleanAgentHomes(); });

const INVALID = { reading: [answer({ units: [] })], composing: [] };

async function requestedDocument(scenario: { claude?: unknown; codex?: unknown }) {
  const world = await documentWorld();
  const input = specInput(world, (await saveSpec(world)).artifactId);
  const home = await agentHome(scenario);
  return { world, input, home, worker: textWorker(world as never, home) };
}

describe("automatic retry of a work document", () => {
  it("CA-09 repeats a failure once and then keeps its reason until someone retries", async () => {
    const { world, input, worker } = await requestedDocument({ claude: INVALID });
    await world.service.ensure(world.owner, input);
    await worker.tick();
    expect(await requestsOf(world)).toMatchObject([{ state: "queued", attempts: 1 }]);
    await worker.tick();
    const [failed] = await requestsOf(world);
    expect(failed).toMatchObject({ state: "failed", attempts: 2, reason: expect.stringMatching(/invalid_output|low_fidelity/u) });
    expect(await worker.tick()).toBe(false);
    expect(await world.service.view(world.reader, input)).toMatchObject({ state: "failed", request: { reason: failed!.reason } });
    expect(await world.service.generate(world.reader, input)).toMatchObject({ state: "queued" });
    expect((await requestsOf(world)).map(({ state }) => state)).toEqual(["failed", "queued"]);
  });

  it("CA-01 CA-09 finishes with the same engine and does not generate a ready document again", async () => {
    const { world, input, home, worker } = await requestedDocument({ claude: specStages() });
    await world.service.ensure(world.owner, input);
    await worker.tick();
    expect(await world.service.view(world.reader, input)).toMatchObject({ state: "ready", experience: { content: { units: [{ statement: "Rode os testes." }] }, report: { missingRoles: expect.any(Array) } } });
    expect(await world.service.generate(world.reader, input)).toMatchObject({ state: "ready" });
    expect(await requestsOf(world)).toHaveLength(1);
    expect(await stageCalls(home, "reading")).toBe(1);
  });

  it("CA-11 uses the agent chosen for Skill Human in the project settings", async () => {
    const { world, input, worker } = await requestedDocument({ codex: specStages("Lida pelo Codex.") });
    const choice = { provider: "codex", model: "gpt-6.1-sol", effort: "low" } as const;
    await new DrizzleAgentSettingsDao(world.database).save({ ...choice, projectId: world.project.id, agent: "skill_human", expectedVersion: 0, updatedBy: world.owner.userId });
    await world.service.ensure(world.owner, input);
    await worker.tick();
    expect(await world.service.view(world.owner, input)).toMatchObject({ state: "ready", experience: { content: { units: [{ statement: "Lida pelo Codex." }] } } });
  });
});
