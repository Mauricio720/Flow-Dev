import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { comprehensionImages, comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, experienceContent, type ComprehensionWorld } from "./comprehension-service-support";
import { agentHome, answer, cleanAgentHomes, drawing, illustrationWorker, requestedWorld, script, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const content = experienceContent("Rode os testes.", ["mapa", "fluxo"]);
const illustrations = async (world: ComprehensionWorld) => (await world.service.view(world.ana, world.input)).experience!.illustrations;
const imageRequests = async (world: ComprehensionWorld) => (await world.database.select().from(comprehensionRequests)).filter((request) => request.kind === "illustration");

async function textReady() {
  const setup = await requestedWorld({ claude: answer(content), codex: drawing("Mapa das etapas") });
  await textWorker(setup.world, setup.home).tick();
  return setup;
}

describe("ComprehensionIllustrationWorker", () => {
  it("V-07j makes the text readable before the two images and then shows both", async () => {
    const { world, home } = await textReady();
    expect((await world.service.view(world.ana, world.input)).state).toBe("ready");
    expect(await illustrations(world)).toMatchObject([{ key: "mapa", imageId: null, request: { state: "queued" } }, { key: "fluxo", imageId: null, request: { state: "queued" } }]);
    const worker = illustrationWorker(world, home);
    expect([await worker.tick(), await worker.tick(), await worker.tick()]).toEqual([true, true, false]);
    expect(await illustrations(world)).toMatchObject([{ key: "mapa", altText: "Mapa das etapas", request: { state: "ready" } }, { key: "fluxo", altText: "Mapa das etapas", request: { state: "ready" } }]);
    expect((await illustrations(world)).every((item) => typeof item.imageId === "string")).toBe(true);
  });

  it("asks for at most two illustrations even when three are suggested", async () => {
    const setup = await requestedWorld({ claude: answer(experienceContent("Rode os testes.", ["um", "dois", "tres"])) });
    await textWorker(setup.world, setup.home).tick();
    expect((await illustrations(setup.world)).map((item) => item.key)).toEqual(["um", "dois"]);
    expect(await imageRequests(setup.world)).toHaveLength(2);
  });

  it("V-07k keeps the Claude text ready and fails both images when Codex has no login", async () => {
    const { world } = await textReady();
    const worker = illustrationWorker(world, await agentHome({ codex: drawing() }, false));
    await worker.tick();
    await worker.tick();
    expect((await world.service.view(world.ana, world.input)).state).toBe("ready");
    expect(await illustrations(world)).toMatchObject([{ imageId: null, request: { state: "failed", reason: "agent_unavailable" } }, { imageId: null, request: { state: "failed", reason: "agent_unavailable" } }]);
  });

  it("V-07l discards an image drawn for a text that was regenerated meanwhile", async () => {
    const { world, home } = await textReady();
    const pidFile = join(home, "pid.json");
    await script(home, { claude: answer(experienceContent("Versão nova.", ["novo"])), codex: { mode: "hang", value: { altText: "Antiga" }, pidFile } });
    const drawingOld = illustrationWorker(world, home, { heartbeatMs: 100 }).tick();
    await expect.poll(() => readFile(pidFile, "utf8").catch(() => ""), { timeout: 5000 }).toContain("pid");
    await world.service.generate(world.ana, world.input);
    await textWorker(world, home).tick();
    await drawingOld;
    expect(await world.database.select().from(comprehensionImages)).toEqual([]);
    expect((await imageRequests(world)).map((request) => [request.illustrationKey, request.state]).sort()).toEqual([["fluxo", "cancelled"], ["mapa", "cancelled"], ["novo", "queued"]]);
  });

  it("V-07m keeps the current image when Gerar outra fails and swaps its id when it succeeds", async () => {
    const { world, home } = await textReady();
    const worker = illustrationWorker(world, home);
    await worker.tick();
    await worker.tick();
    const view = (await world.service.view(world.ana, world.input)).experience!;
    const redo = { projectId: world.project.id, experienceId: view.id, key: "mapa" };
    await script(home, { codex: { mode: "answer", value: { altText: "Sem arquivo" } } });
    await world.service.redoIllustration(world.ana, redo);
    await worker.tick();
    expect((await illustrations(world))[0]).toMatchObject({ imageId: view.illustrations[0]!.imageId, request: { state: "failed", reason: "image_missing" } });
    await script(home, { codex: drawing("Desenho novo") });
    await world.service.redoIllustration(world.ana, redo);
    await worker.tick();
    const [redrawn] = await illustrations(world);
    expect(redrawn).toMatchObject({ altText: "Desenho novo", request: { state: "ready" } });
    expect(redrawn!.imageId).not.toBe(view.illustrations[0]!.imageId);
  });
});
