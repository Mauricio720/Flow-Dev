import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { comprehensionImages, comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";
import { agentHome, cleanAgentHomes, drawing, illustrationWorker, requestedWorld, script, staged, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const mapa = { key: "mapa", purpose: "Mostrar o caminho", scene: "Um farol conduz barcos" };
const fluxo = { key: "fluxo", purpose: "Mostrar a ordem", scene: "Uma fila de pessoas no balcão" };
const illustrations = async (world: ComprehensionWorld) => (await world.service.view(world.ana, world.input)).experience!.illustrations;
const requests = async (world: ComprehensionWorld, kind: string) => (await world.database.select().from(comprehensionRequests)).filter((request) => request.kind === kind);
const queuedDrawings = async (world: ComprehensionWorld) => (await requests(world, "illustration")).filter((request) => request.state === "queued").map((request) => request.illustrationKey);
const imageIds = async (world: ComprehensionWorld) => Object.fromEntries((await illustrations(world)).map((item) => [item.key, item.imageId]));

async function drawnWorld() {
  const setup = await requestedWorld({ claude: staged("Rode os testes.", [mapa, fluxo]), codex: drawing() });
  await textWorker(setup.world, setup.home).tick();
  const worker = illustrationWorker(setup.world, setup.home);
  await worker.tick();
  await worker.tick();
  return { ...setup, worker, before: await imageIds(setup.world) };
}

async function regenerate({ world, home }: { world: ComprehensionWorld; home: string }, drawings: (typeof mapa)[]) {
  await script(home, { claude: staged("Rode os testes.", drawings), codex: drawing() });
  await world.service.generate(world.ana, world.input);
  await textWorker(world, home).tick();
}

describe("imagens mantidas", () => {
  it("MC V-04d mantém o id da imagem sem novo pedido, mesmo com as chaves trocadas", async () => {
    const setup = await drawnWorld();
    await regenerate(setup, [{ ...mapa, key: "fluxo" }, { ...fluxo, key: "mapa" }]);
    expect(await imageIds(setup.world)).toEqual({ fluxo: setup.before.mapa, mapa: setup.before.fluxo });
    expect(await queuedDrawings(setup.world)).toEqual([]);
    expect(await setup.worker.tick()).toBe(false);
  });

  it("MC V-04e pede só a cena que mudou e descarta a imagem antiga dela", async () => {
    const setup = await drawnWorld();
    await regenerate(setup, [mapa, { ...fluxo, scene: "Uma escada com três degraus" }]);
    expect(await queuedDrawings(setup.world)).toEqual(["fluxo"]);
    expect(await imageIds(setup.world)).toEqual({ mapa: setup.before.mapa, fluxo: null });
    expect((await setup.world.database.select().from(comprehensionImages)).map((image) => image.id)).toEqual([setup.before.mapa]);
  });

  it("MC V-04f refaz a imagem antiga sem identidade", async () => {
    const setup = await drawnWorld();
    await setup.world.database.update(comprehensionImages).set({ identity: null });
    await regenerate(setup, [mapa, fluxo]);
    expect((await queuedDrawings(setup.world)).sort()).toEqual(["fluxo", "mapa"]);
    expect(await setup.world.database.select().from(comprehensionImages)).toEqual([]);
  });

  it("MC V-04g manda à CLI de imagem só a finalidade e a cena", async () => {
    const { world, home } = await requestedWorld({ claude: staged("Rode os testes.", [mapa]) });
    await textWorker(world, home).tick();
    const recordFile = join(home, "image-record.json");
    await script(home, { codex: drawing("Farol", { recordFile }) });
    await illustrationWorker(world, home).tick();
    const { args, stdin } = JSON.parse(await readFile(recordFile, "utf8")) as { args: string[]; stdin: string };
    const sent = `${args.join(" ")}\n${stdin}`;
    expect(sent).toContain(mapa.purpose);
    expect(sent).toContain(mapa.scene);
    for (const leaked of [SKILL_TEXT.split("\n").at(-2)!, "Rode os testes.", "SKILL.md", ".agents/skills"]) expect(sent).not.toContain(leaked);
  });

  it("MC V-04h deixa a experiência completa sem login no Codex e repete só o pedido da imagem", async () => {
    const { world, home } = await requestedWorld({ claude: staged("Rode os testes.", [mapa]) });
    await textWorker(world, home).tick();
    await illustrationWorker(world, await agentHome({ codex: drawing() }, false)).tick();
    expect(await world.service.view(world.ana, world.input)).toMatchObject({ state: "ready", experience: { origin: "composed", illustrations: [{ imageId: null, request: { state: "failed", reason: "agent_unavailable" } }] } });
    const experienceId = (await world.service.view(world.ana, world.input)).experience!.id;
    await world.service.redoIllustration(world.ana, { projectId: world.project.id, experienceId, key: "mapa" });
    expect(await queuedDrawings(world)).toEqual(["mapa"]);
    expect(await requests(world, "text")).toHaveLength(1);
  });
});
