import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import type { ExperienceContent } from "../src/application/comprehension/experienceContent";
import { ComprehensionController } from "../src/controllers/comprehensionController";
import { createComprehensionRouter } from "../src/routers/comprehension";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, completeQueuedText, comprehensionWorld, dropIllustrationRequests, experienceContent, linkFolder, seedImage, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";
import { agentHome, cleanAgentHomes, drawing, illustrationWorker, script } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const outcome = { title: "Segue", detail: "Pode seguir.", unitIds: ["u1"] };
const block = { depth: "functional" as const, unitIds: ["u1"] };

function sixBlocks(): ExperienceContent {
  const [unit] = experienceContent().units;
  return { version: 1, units: [unit!], blocks: [
    { ...block, id: "texto", depth: "overview", title: "Texto", type: "text", body: "Resumo." },
    { ...block, id: "tabela", title: "Tabela", type: "table", columns: ["Passo"], rows: [["Testar"]] },
    { ...block, id: "fluxo", title: "Fluxo", type: "flow", nodes: [{ id: "a", label: "Ler", detail: "D", inputs: [], outputs: [], unitIds: ["u1"] }], edges: [] },
    { ...block, id: "simulacao", title: "Simulação", type: "simulation", conditions: [{ id: "c", label: "Teste", options: [{ id: "s", label: "Sim" }, { id: "n", label: "Não" }] }], rules: [], fallback: outcome },
    { ...block, id: "comparacao", depth: "technical", title: "Comparação", type: "comparison", scenarios: [{ title: "A", verdict: "right", body: "Bom.", code: null, unitIds: ["u1"] }, { title: "B", verdict: "wrong", body: "Ruim.", code: null, unitIds: ["u1"] }] },
    { ...block, id: "desenho", title: "Desenho", type: "illustration", key: "mapa", purpose: "Explicar o mapa", scene: "Um mapa sobre a mesa" },
  ] };
}

const callerOf = (world: ComprehensionWorld) => createComprehensionRouter(new ComprehensionController(world.service)).createCaller({ principal: world.ana, requestId: "legacy-view" });
const stored = async (world: ComprehensionWorld) => (await world.database.select().from(comprehensionExperiences))[0]!;

async function legacyWorld(content = sixBlocks()) {
  const world = await comprehensionWorld();
  await linkFolder(world, world.ana.userId);
  await world.service.generate(world.ana, world.input);
  const claim = await completeQueuedText(world, content);
  await dropIllustrationRequests(world, claim.experienceId);
  return { world, experienceId: claim.experienceId };
}

describe("experiência da versão anterior", () => {
  it("MC V-06e abre pela API como v2 inteira, com as mesmas evidências e sem tocar o banco", async () => {
    const { world, experienceId } = await legacyWorld();
    const location = { u1: [{ path: "SKILL.md", start: SKILL_TEXT.indexOf("Sempre"), end: SKILL_TEXT.indexOf("Sempre") + 22 }] };
    const report = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: location };
    await world.database.update(comprehensionExperiences).set({ report }).where(eq(comprehensionExperiences.id, experienceId));
    const before = await stored(world);
    const requests = await world.database.select().from(comprehensionRequests);
    const { experience } = await callerOf(world).view(world.input);
    expect(experience).toMatchObject({ readable: true, origin: "legacy", literalPanes: [], content: { version: 2, plan: null }, report: { locations: location, discardedModules: [], doubtfulForce: [] } });
    expect(experience!.content!.sections.map((section) => section.modules.map((module) => [module.id, module.type]))).toEqual([[["texto", "text"]], [["tabela", "table"]], [["fluxo", "journey"]], [["simulacao", "simulation"]], [["comparacao", "comparison"]], [["desenho", "illustration"]]]);
    expect(experience!.content!.units).toEqual([{ ...experienceContent().units[0], severity: null, state: null }]);
    expect(await stored(world)).toEqual(before);
    expect(await world.database.select().from(comprehensionRequests)).toEqual(requests);
  });

  it("MC V-06f não entrega conteúdo de um formato mais novo, mantém a fonte e aceita Gerar de novo", async () => {
    const { world, experienceId } = await legacyWorld();
    await world.database.update(comprehensionExperiences).set({ contractVersion: 3 }).where(eq(comprehensionExperiences.id, experienceId));
    const view = await callerOf(world).view(world.input);
    expect(view.experience).toMatchObject({ readable: false, content: null, report: null, origin: null, illustrations: [], files: [{ path: "SKILL.md", text: SKILL_TEXT }] });
    expect(view.source.files).toEqual([{ path: "SKILL.md", text: SKILL_TEXT }]);
    const request = await callerOf(world).generate(world.input);
    expect(request).toMatchObject({ kind: "text", state: "queued", stage: null });
    expect((await world.database.select().from(comprehensionRequests)).filter((row) => row.state === "queued")).toHaveLength(1);
  });

  it("MC V-06g mostra a imagem já gerada e Gerar outra desenha a partir da mesma cena", async () => {
    const { world, experienceId } = await legacyWorld();
    const image = await seedImage(world, experienceId, "mapa");
    expect((await world.service.view(world.ana, world.input)).experience!.illustrations).toEqual([{ key: "mapa", imageId: image.id, altText: "Imagem mapa", request: null }]);
    const home = await agentHome({});
    const recordFile = join(home, "record.json");
    await script(home, { codex: drawing("Mapa novo", { recordFile }) });
    await world.service.redoIllustration(world.ana, { projectId: world.project.id, experienceId, key: "mapa" });
    expect(await illustrationWorker(world, home).tick()).toBe(true);
    const { stdin } = JSON.parse(await readFile(recordFile, "utf8")) as { stdin: string };
    expect(stdin).toContain("Explicar o mapa");
    expect(stdin).toContain("Um mapa sobre a mesa");
    const [redrawn] = (await world.service.view(world.ana, world.input)).experience!.illustrations;
    expect(redrawn).toMatchObject({ altText: "Mapa novo", request: { state: "ready" } });
  });
});
