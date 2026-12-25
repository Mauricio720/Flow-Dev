import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, putFile, SKILL_PATH, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";
import { answer, cleanAgentHomes, composedOf, readingOf, requestedWorld, script, stageCalls, staged, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const MINUTE_MS = 60_000;
const view = (world: ComprehensionWorld) => world.service.view(world.ana, world.input);
const stored = async (world: ComprehensionWorld, id: string) => (await world.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, id)))[0]!;
const refused = answer({ plan: null, sections: [] });
const failingComposition = { claude: { reading: [readingOf()], composing: [refused] } };
const calls = async (home: string) => [await stageCalls(home, "reading"), await stageCalls(home, "composing")];

async function partialWorld() {
  const setup = await requestedWorld(failingComposition);
  await textWorker(setup.world, setup.home).tick();
  return setup;
}

describe("retomada das etapas", () => {
  it("MC V-05q refaz só a composição e troca a leitura parcial pela explicação", async () => {
    const { world, home } = await partialWorld();
    expect((await view(world)).experience?.origin).toBe("partial");
    await script(home, { claude: { reading: [readingOf("Não deveria ler.")], composing: [refused, refused, composedOf()] } });
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "ready", experience: { origin: "composed", content: { units: [{ statement: "Rode os testes." }] } } });
    expect(await calls(home)).toEqual([1, 3]);
  });

  it("MC V-05r lê e compõe de novo quando a fonte mudou depois da falha", async () => {
    const { world, home, folder } = await partialWorld();
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}\nRegra nova.\n`);
    await script(home, { claude: staged("Leitura da fonte nova.") });
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await view(world)).toMatchObject({ state: "ready", experience: { outdated: false, content: { units: [{ statement: "Leitura da fonte nova." }] } } });
    expect(await calls(home)).toEqual([2, 3]);
  });

  it("MC V-05s retoma na composição depois de o serviço cair, com uma leitura no total", async () => {
    const { world, home, request } = await requestedWorld();
    const pidFile = join(home, "composing-pid.json");
    await script(home, { claude: { reading: [readingOf()], composing: [{ mode: "sleep", ms: 30_000, pidFile }, composedOf()] } });
    let time = Date.now();
    const shutdown = new AbortController();
    const running = textWorker(world, home, { now: () => new Date(time) }).tick(shutdown.signal);
    await expect.poll(() => readFile(pidFile, "utf8").catch(() => ""), { timeout: 5000 }).toContain("pid");
    shutdown.abort();
    await running;
    expect(await stored(world, request.id)).toMatchObject({ state: "running", stage: "composing" });
    time += 2 * MINUTE_MS;
    expect(await textWorker(world, home, { now: () => new Date(time) }).tick()).toBe(true);
    expect(await stored(world, request.id)).toMatchObject({ state: "ready", attempts: 2 });
    expect(await calls(home)).toEqual([1, 2]);
  });

  it("MC V-05t volta à fila uma vez no erro da CLI e falha no segundo, com leitura parcial", async () => {
    const { world, home, request } = await requestedWorld({ claude: { reading: [readingOf()], composing: [{ mode: "fail" }] } });
    const worker = textWorker(world, home);
    await worker.tick();
    expect(await stored(world, request.id)).toMatchObject({ state: "queued", attempts: 1, stage: "composing", knowledge: { version: 2 } });
    expect((await view(world)).experience).toBeNull();
    await worker.tick();
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason: "provider_failed", attempts: 2 });
    expect((await view(world)).experience?.origin).toBe("partial");
    expect(await calls(home)).toEqual([1, 2]);
  });

  it("MC V-05u reaproveita a leitura após cancelar e refaz as duas etapas em Gerar de novo", async () => {
    const { world, home } = await partialWorld();
    const queued = await world.service.generate(world.ana, world.input);
    await world.service.cancel(world.ana, { ...world.input, requestId: queued.id });
    await script(home, { claude: { reading: [readingOf("Outra leitura.")], composing: [composedOf()] } });
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await calls(home)).toEqual([1, 3]);
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    expect(await calls(home)).toEqual([2, 4]);
    expect((await view(world)).experience?.content?.units[0]?.statement).toBe("Outra leitura.");
  });
});
