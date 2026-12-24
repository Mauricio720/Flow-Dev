import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ComprehensionError } from "../src/application/comprehension/comprehensionErrors";
import { ComprehensionRegistry } from "../src/application/comprehension/comprehensionRegistry";
import { comprehensionExperiences, comprehensionOpenings, comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, completeQueuedText, comprehensionWorld, experienceContent, linkFolder, putFile, SKILL_PATH, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

const CHANGED_TEXT = `${SKILL_TEXT}\nLinha que só a nova versão tem.\n`;

async function generated(world: ComprehensionWorld, statement: string) {
  await world.service.generate(world.ana, world.input);
  await completeQueuedText(world, experienceContent(statement));
  return (await world.service.view(world.ana, world.input)).experience!;
}

describe("ComprehensionService.view", () => {
  it("V-06a shows another member the experience of identical content without a new request", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    await linkFolder(world, world.bruno.userId);
    const mine = await generated(world, "Rode os testes.");
    const view = await world.service.view(world.bruno, world.input);
    expect(view).toMatchObject({ state: "ready", request: null, experience: { id: mine.id, outdated: false, content: { units: [{ statement: "Rode os testes." }] } } });
    expect(await world.database.select().from(comprehensionRequests)).toHaveLength(1);
  });

  it("V-06b hides every trace of another person's text when one line differs", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId, { [SKILL_PATH]: `${SKILL_TEXT}\nSegredo ainda sem push.\n` });
    await linkFolder(world, world.bruno.userId);
    await generated(world, "Frase exclusiva da Ana.");
    const view = await world.service.view(world.bruno, world.input);
    expect(view).toMatchObject({ state: "none", experience: null, request: null });
    expect(JSON.stringify(view)).not.toMatch(/Segredo ainda sem push|Frase exclusiva da Ana/u);
  });

  it("V-06c keeps the previous experience and its files when the source changes", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId);
    const before = await generated(world, "Rode os testes.");
    await putFile(folder, SKILL_PATH, CHANGED_TEXT);
    const view = await world.service.view(world.ana, world.input);
    expect(view.state).toBe("outdated");
    expect(view.experience).toMatchObject({ id: before.id, outdated: true, files: [{ path: "SKILL.md", text: SKILL_TEXT }], content: { units: [{ statement: "Rode os testes." }] } });
    expect(view.source.files).toEqual([{ path: "SKILL.md", text: CHANGED_TEXT }]);
  });

  it("V-06d marks an experience of an unknown contract version as unreadable", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    const before = await generated(world, "Rode os testes.");
    await world.database.update(comprehensionExperiences).set({ contractVersion: 99 }).where(eq(comprehensionExperiences.id, before.id));
    const view = await world.service.view(world.ana, world.input);
    expect(view.experience).toMatchObject({ readable: false, content: null, report: null, illustrations: [] });
    await world.service.generate(world.ana, world.input);
    expect((await world.service.view(world.ana, world.input)).experience).toMatchObject({ readable: false, content: null });
  });

  it("V-08a refuses a source of another type with its own rule and stores nothing", async () => {
    const denying = { type: "private-doc", resolve: async () => { throw new ComprehensionError("source_forbidden"); } };
    const world = await comprehensionWorld({ registry: new ComprehensionRegistry([denying], []) });
    const input = { ...world.input, sourceType: "private-doc" };
    await expect(world.service.view(world.ana, input)).rejects.toMatchObject({ reason: "source_forbidden" });
    await expect(world.service.generate(world.ana, input)).rejects.toMatchObject({ reason: "source_forbidden" });
    expect(await world.database.select().from(comprehensionExperiences)).toEqual([]);
    expect(await world.database.select().from(comprehensionRequests)).toEqual([]);
    expect(await world.database.select().from(comprehensionOpenings)).toEqual([]);
  });
});
