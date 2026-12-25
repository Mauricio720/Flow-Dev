import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { ComprehensionTextGateway } from "../src/application/comprehension/comprehensionGateways";
import { LocalComprehensionTextGateway } from "../src/infra/comprehension/localComprehensionTextGateway";
import { comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, completeQueuedText, experienceContent, type ComprehensionWorld } from "./comprehension-service-support";
import { answer, cleanAgentHomes, composedOf, providerRunner, readingOf, requestedWorld, script, stageCalls, staged, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const view = (world: ComprehensionWorld) => world.service.view(world.ana, world.input);
const stored = async (world: ComprehensionWorld, id: string) => (await world.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, id)))[0]!;
const badReading = { claude: { reading: answer({ units: "nenhuma" }), composing: composedOf() } };
const badComposition = { claude: { reading: [readingOf("Leitura nova.")], composing: [answer({ plan: null, sections: [] })] } };

function observed(world: ComprehensionWorld, home: string, stages: unknown[]) {
  const real = new LocalComprehensionTextGateway(providerRunner(home));
  const seen = async () => { stages.push((await view(world)).request?.stage); };
  const gateway: ComprehensionTextGateway = {
    read: async (input) => { await seen(); return real.read(input); },
    compose: async (input) => { await seen(); return real.compose(input); },
  };
  return textWorker(world, home, { gateway });
}

describe("geração em duas etapas", () => {
  it("MC V-05l mostra a etapa leitura, depois composição e, no fim, a experiência com plano e seções", async () => {
    const { world, home, request } = await requestedWorld();
    const stages: unknown[] = [];
    await observed(world, home, stages).tick();
    expect(stages).toEqual(["reading", "composing"]);
    expect(await view(world)).toMatchObject({ state: "ready", request: null, experience: { origin: "composed", content: { version: 2, plan: { mentalModel: "Uma regra simples." }, sections: [{ id: "s1" }] } } });
    expect(await stored(world, request.id)).toMatchObject({ state: "ready", knowledge: null });
  });

  it("MC V-05m falha na leitura sem leitura parcial e mantém a experiência que existia", async () => {
    const { world, home, request } = await requestedWorld(badReading);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "failed", experience: null, request: { state: "failed", reason: "invalid_output", stage: "reading" } });
    expect(await stored(world, request.id)).toMatchObject({ knowledge: null });
    await script(home, { claude: staged() });
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    await script(home, badReading);
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "ready", request: { state: "failed", reason: "invalid_output" }, experience: { origin: "composed", content: { units: [{ statement: "Rode os testes." }] } } });
  });

  it("MC V-05n mostra a leitura parcial com o motivo quando a composição falha sem experiência", async () => {
    const { world, home } = await requestedWorld(badComposition);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "failed", request: { state: "failed", reason: "composition_invalid", stage: "composing" }, experience: { origin: "partial", content: { units: [{ statement: "Leitura nova." }], plan: null, sections: [] } } });
  });

  it("MC V-05n mantém a experiência v2 quando a composição seguinte falha", async () => {
    const { world, home } = await requestedWorld();
    await textWorker(world, home).tick();
    await script(home, badComposition);
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "ready", request: { reason: "composition_invalid" }, experience: { origin: "composed", content: { units: [{ statement: "Rode os testes." }] } } });
  });

  it("MC V-05n mantém a experiência v1 quando a composição falha", async () => {
    const { world, home } = await requestedWorld(badComposition);
    await completeQueuedText(world, experienceContent("Regra antiga."));
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "ready", request: { reason: "composition_invalid" }, experience: { origin: "legacy", content: { units: [{ statement: "Regra antiga." }] } } });
  });

  it("MC V-05o fica pronta quando a segunda composição é aceita, com uma leitura só", async () => {
    const { world, home } = await requestedWorld({ claude: { reading: [readingOf()], composing: [answer({ plan: null, sections: [] }), composedOf()] } });
    await textWorker(world, home).tick();
    expect((await view(world)).state).toBe("ready");
    expect([await stageCalls(home, "reading"), await stageCalls(home, "composing")]).toEqual([1, 2]);
  });

  it("MC V-05p encerra com composition_invalid após duas recusas, sem tentativa automática", async () => {
    const { world, home, request } = await requestedWorld(badComposition);
    const worker = textWorker(world, home);
    await worker.tick();
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason: "composition_invalid", attempts: 1 });
    expect(await worker.tick()).toBe(false);
    expect([await stageCalls(home, "reading"), await stageCalls(home, "composing")]).toEqual([1, 2]);
  });
});
