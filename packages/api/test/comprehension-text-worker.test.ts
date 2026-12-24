import { eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { comprehensionRequests, projectAgentSettings } from "../src/infra/database/schema";
import { closeComprehensionWorld, experienceContent, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";
import { answer, cleanAgentHomes, requestedWorld, script, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const usageLimit = { mode: "raw", stdout: JSON.stringify({ type: "result", is_error: true, result: "Claude AI usage limit reached" }), exitCode: 1 };
const stored = async (world: ComprehensionWorld, id: string) => (await world.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, id)))[0]!;

function withMissingExcerpts(total: number, missing: number) {
  const content = experienceContent();
  const units = Array.from({ length: total }, (_value, index) => ({ ...content.units[0]!, id: `u${index + 1}`, evidence: [{ path: "SKILL.md", excerpt: index < missing ? `Trecho inventado ${index}` : "Sempre rode os testes." }] }));
  return { ...content, units };
}

describe("ComprehensionTextWorker", () => {
  it("V-05r turns a queued request into an experience with report and missing roles", async () => {
    const { world, home } = await requestedWorld();
    expect(await textWorker(world, home).tick()).toBe(true);
    const view = await world.service.view(world.ana, world.input);
    expect(view).toMatchObject({ state: "ready", request: null, experience: { outdated: false, content: { units: [{ statement: "Rode os testes." }] } } });
    expect(view.experience!.report).toMatchObject({ requiredUnits: 1, discardedUnits: 0, missingRoles: ["objective", "triggers", "limits", "flow", "decisions", "result"] });
    expect(view.experience!.report!.locations.u1).toEqual([{ path: "SKILL.md", start: SKILL_TEXT.indexOf("Sempre"), end: SKILL_TEXT.indexOf("Sempre") + "Sempre rode os testes.".length }]);
  });

  it("V-05s keeps the previous experience when the next generation hits the usage limit", async () => {
    const { world, home } = await requestedWorld();
    await textWorker(world, home).tick();
    await world.service.generate(world.ana, world.input);
    await script(home, { claude: usageLimit });
    await textWorker(world, home).tick();
    const view = await world.service.view(world.ana, world.input);
    expect(view).toMatchObject({ state: "ready", request: { state: "failed", reason: "usage_limit" }, experience: { content: { units: [{ statement: "Rode os testes." }] } } });
  });

  it("V-05t shows the previous content while regenerating and the new one afterwards", async () => {
    const { world, home } = await requestedWorld();
    await textWorker(world, home).tick();
    await script(home, { claude: { mode: "answer", value: experienceContent("Versão nova.") } });
    await world.service.generate(world.ana, world.input);
    const statement = async () => (await world.service.view(world.ana, world.input)).experience!.content!.units[0]!.statement;
    expect(await statement()).toBe("Rode os testes.");
    await textWorker(world, home).tick();
    expect(await statement()).toBe("Versão nova.");
  });

  it.each([
    ["5 of 20 invented excerpts", withMissingExcerpts(20, 5), "low_fidelity"],
    ["an answer outside the contract", { version: 1, units: "nenhuma" }, "invalid_output"],
  ])("V-05u fails %s without a second attempt", async (_name, value, reason) => {
    const { world, home, request } = await requestedWorld({ claude: answer(value) });
    const worker = textWorker(world, home);
    await worker.tick();
    expect(await stored(world, request.id)).toMatchObject({ state: "failed", reason, attempts: 1 });
    expect(await worker.tick()).toBe(false);
  });

  it("V-09h calls the Codex CLI with the model and effort saved for Skill Human", async () => {
    const { world, home } = await requestedWorld();
    await world.database.insert(projectAgentSettings).values({ projectId: world.project.id, agent: "skill_human", provider: "codex", model: "gpt-6.1-sol", effort: "high", updatedBy: world.admin.userId });
    const recordFile = join(home, "record.json");
    await script(home, { codex: { mode: "answer", value: experienceContent(), recordFile }, claude: usageLimit });
    await textWorker(world, home).tick();
    const { args } = JSON.parse(await readFile(recordFile, "utf8")) as { args: string[] };
    expect(args[0]).toBe("exec");
    expect(args.join(" ")).toContain("-m gpt-6.1-sol");
    expect(args).toContain("model_reasoning_effort=high");
    expect((await world.service.view(world.ana, world.input)).state).toBe("ready");
  });
});
