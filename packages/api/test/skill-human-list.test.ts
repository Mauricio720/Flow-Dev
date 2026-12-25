import { execFileSync } from "node:child_process";
import { rm } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { SkillHumanController } from "../src/controllers/skillHumanController";
import { createSkillHumanRouter } from "../src/routers/skillHuman";
import { createSkillHumanCatalogService } from "../src/infra/comprehensionComposition";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";
import { closeComprehensionWorld, completeQueuedText, comprehensionWorld, HOST_ID, linkFolder, putFile, SKILL_PATH, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

const ITEMS_PER_KIND = 50;
const LIMIT_MS = 2000;

const callerOf = (world: ComprehensionWorld) => createSkillHumanRouter(new SkillHumanController(createSkillHumanCatalogService(world.database, HOST_ID))).createCaller({ principal: world.ana, requestId: "skill-human-list" });
const catalogOf = async (world: ComprehensionWorld) => {
  const catalog = await callerOf(world).catalog({ projectId: world.project.id });
  if (catalog.kind !== "ready") throw new Error(`Unexpected catalog ${catalog.kind}`);
  return catalog;
};
const skill = (name: string, body: string) => `---\nname: ${name}\ndescription: Skill ${name}\n---\n${body}\n`;

describe("skillHuman.catalog", () => {
  it("V-01n lists the three groups with each item's state and no file text", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId, { [SKILL_PATH]: SKILL_TEXT, ".agents/rules/padrao.md": "# Padrão\n\nRegra curta.\n", "AGENTS.md": "# Projeto\n\nContexto SIGILOSO-DO-CORPO.\n" });
    await world.service.generate(world.ana, world.input);
    await completeQueuedText(world);
    await world.service.view(world.ana, world.input);
    const rule = { ...world.input, ref: Buffer.from(".agents/rules/padrao.md").toString("base64url") };
    await world.service.generate(world.ana, rule);
    const catalog = await catalogOf(world);
    expect(catalog.groups.map((group) => [group.type, group.items.map((item) => [item.name, item.state, item.requestActive])])).toEqual([["instruction", [["AGENTS.md", "none", false]]], ["rule", [["padrao", "generating", true]]], ["skill", [["demo", "ready", false]]]]);
    expect(catalog.groups[2]!.items[0]).toMatchObject({ description: "Demo", paths: [SKILL_PATH], otherVersions: [], blocked: null });
    expect(JSON.stringify(catalog)).not.toContain("Sempre rode os testes.");
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}\nMudou.\n`);
    expect((await catalogOf(world)).groups[2]!.items[0]).toMatchObject({ state: "outdated", requestActive: false });
  });

  it("keeps an item above the size limit in the list, blocked", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId, { [SKILL_PATH]: "a".repeat(1_048_577) });
    expect((await catalogOf(world)).groups[2]!.items).toMatchObject([{ name: "demo", blocked: "too_large", state: "none" }]);
  });

  it("MC V-09k lista a leitura parcial como falha ou em geração, e a v1 como pronta", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    const stateOf = async () => (await catalogOf(world)).groups[2]!.items[0]!.state;
    await world.service.generate(world.ana, world.input);
    await completeQueuedText(world);
    expect(await stateOf()).toBe("ready");
    const partial = { version: 2, units: [], plan: null, sections: [] };
    await world.database.update(comprehensionExperiences).set({ contractVersion: partial.version, content: partial });
    await world.database.update(comprehensionRequests).set({ state: "failed", reason: "composition_invalid", stage: "composing" }).where(eq(comprehensionRequests.kind, "text"));
    expect(await stateOf()).toBe("failed");
    expect(await world.service.view(world.ana, world.input)).toMatchObject({ state: "failed", experience: { origin: "partial" } });
    expect(await stateOf()).toBe("failed");
    await world.service.generate(world.ana, world.input);
    expect(await stateOf()).toBe("generating");
    expect((await world.service.view(world.ana, world.input)).state).toBe("generating");
  });

  it("V-01o answers why there is no usable folder", async () => {
    const world = await comprehensionWorld();
    expect(await callerOf(world).catalog({ projectId: world.project.id })).toEqual({ kind: "checkout_missing" });
    const folder = await linkFolder(world, world.ana.userId);
    await rm(folder, { recursive: true });
    expect(await callerOf(world).catalog({ projectId: world.project.id })).toEqual({ kind: "checkout_invalid" });
  });

  it("V-14a lists 100 items with states in up to two seconds", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId, {});
    for (let index = 0; index < ITEMS_PER_KIND; index += 1) {
      await putFile(folder, `.agents/skills/s${index}/SKILL.md`, skill(`s${index}`, `Leia \`ref.md\` e \`rules/r${index}.md\`.`));
      await putFile(folder, `.agents/skills/s${index}/ref.md`, `Referência ${index}.`);
      await putFile(folder, `.claude/skills/s${index}/SKILL.md`, skill(`s${index}`, `Leia \`ref.md\` e \`rules/r${index}.md\`.`));
      await putFile(folder, `.claude/skills/s${index}/ref.md`, `Referência ${index}.`);
      await putFile(folder, `.agents/rules/r${index}.md`, `# Regra ${index}\n\nTexto.`);
    }
    execFileSync("git", ["add", "-A"], { cwd: folder });
    const startedAt = performance.now();
    const catalog = await catalogOf(world);
    expect(performance.now() - startedAt).toBeLessThanOrEqual(LIMIT_MS);
    expect(catalog.groups.map((group) => group.items.length)).toEqual([0, ITEMS_PER_KIND, ITEMS_PER_KIND]);
  });
});
