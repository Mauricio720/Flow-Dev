import { afterEach, describe, expect, it } from "vitest";
import { ComprehensionRegistry } from "../src/application/comprehension/comprehensionRegistry";
import { ComprehensionError } from "../src/application/comprehension/comprehensionErrors";
import { comprehensionRequests } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import type { ComprehensionSource } from "../src/application/comprehension/comprehensionSource";
import { closeComprehensionWorld, comprehensionWorld, HOST_ID, linkFolder, putFile, SKILL_PATH, SKILL_TEXT } from "./comprehension-service-support";
import { agentHome, cleanAgentHomes, staged, textWorker } from "./comprehension-worker-support";

afterEach(async () => { await closeComprehensionWorld(); await cleanAgentHomes(); });

const reviewProfile = { id: "review-note", roles: [{ id: "rules", label: "regras" }], reading: "Extraia a nota.", teaching: "Explique a nota.", questions: ["Que regra mudou?"], reportsState: false };

function reviewNoteSource(owner: () => string): ComprehensionSource {
  return {
    type: "review-note",
    resolve: async (actor, input) => {
      if (actor.userId !== owner()) throw new Error("source_forbidden");
      return { title: input.ref, profile: reviewProfile.id, files: [{ path: "SKILL.md", text: "Sempre rode os testes." }], unread: [], relations: [], blocked: null };
    },
  };
}

describe("a new source type", () => {
  it("MC V-10b rejects an unknown spec source before writing a request", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    await expect(world.service.generate(world.ana, { ...world.input, sourceType: "spec" })).rejects.toEqual(new ComprehensionError("source_unknown"));
    expect(await world.database.select().from(comprehensionRequests)).toEqual([]);
  });

  it("V-06i shows a result that finished after the file changed as ready but outdated", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId);
    const home = await agentHome({ claude: staged() });
    await world.service.generate(world.ana, world.input);
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}\nMudou antes de abrir.\n`);
    await textWorker(world, home).tick();
    expect(await world.service.view(world.ana, world.input)).toMatchObject({ state: "outdated", experience: { outdated: true, files: [{ path: "SKILL.md", text: SKILL_TEXT }] } });
  });

  it("V-08b generates, verifies and reads a registered type through the same API and tables", async () => {
    let ownerId = "";
    const registry = new ComprehensionRegistry([reviewNoteSource(() => ownerId)], [reviewProfile]);
    const world = await comprehensionWorld({ registry });
    ownerId = world.ana.userId;
    const home = await agentHome({ claude: staged("Nota conferida.") });
    const input = { projectId: world.project.id, sourceType: "review-note", ref: "nota-1" };
    expect(await world.service.view(world.ana, input)).toMatchObject({ state: "none", source: { title: "nota-1", profile: { id: "review-note" } } });
    await world.service.generate(world.ana, input);
    await textWorker(world, home, { hostId: HOST_ID, registry }).tick();
    const view = await world.service.view(world.ana, input);
    expect(view).toMatchObject({ state: "ready", experience: { content: { units: [{ statement: "Nota conferida." }] }, report: { discardedUnits: 0, missingRoles: [] } } });
  });
});
