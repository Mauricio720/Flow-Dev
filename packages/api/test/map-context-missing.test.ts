import { afterEach, describe, expect, it } from "vitest";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { mapEntities, mapEntityGuides, projectMaps, taskIssueSources, taskMapContextDeliveries, taskMapContexts, taskMapLinks } from "../src/infra/database/schema";
import { eq } from "drizzle-orm";
import { readySetup } from "./terminal-open-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, openInput, readSessionPrompt, sessionFolder } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

type Guide = { path: string; kind: "spec" | "rule"; otherPaths?: string[] };

describe("missing linked map guides", () => {
  it("V-04d opens with a missing spec, records the absence, and leaves the version content unchanged", async () => {
    const { setup, harness } = await readySetup();
    const linked = await linkedTarget(setup);
    await addGuide(setup, linked, { path: "docs/spec.md", kind: "spec" });
    const result = await harness.caller.terminal.open(openInput(setup));
    const prompt = await readSessionPrompt(harness.state, result.sessionId);
    expect(prompt).toContain("mapa-contexto.md");
    const contextFile = await readFile(join(sessionFolder(harness.state, result.sessionId), "contexto/anexos/mapa-contexto.md"), "utf8");
    expect(contextFile).toContain("docs/spec.md (não encontrado nesta pasta)");
    const [delivery] = await setup.database.select().from(taskMapContextDeliveries);
    expect(delivery?.missingGuides).toEqual(["docs/spec.md"]);
    const [context] = await setup.database.select().from(taskMapContexts);
    expect(context!.content).not.toContain("não encontrado nesta pasta");
  });

  it("V-04e uses the same context version when a guide exists in the session checkout", async () => {
    const { setup, clone, harness } = await readySetup();
    const linked = await linkedTarget(setup);
    await addGuide(setup, linked, { path: "docs/spec.md", kind: "spec" });
    await mkdir(join(clone, "docs"), { recursive: true });
    await writeFile(join(clone, "docs/spec.md"), "# Spec\n");
    const first = await harness.caller.terminal.open(openInput(setup));
    const second = await harness.caller.terminal.open(openInput(setup, { requestKey: crypto.randomUUID() }));
    expect(await readSessionPrompt(harness.state, first.sessionId)).not.toContain("não encontrado nesta pasta");
    expect(await readSessionPrompt(harness.state, second.sessionId)).not.toContain("não encontrado nesta pasta");
    const deliveries = await setup.database.select().from(taskMapContextDeliveries);
    expect(deliveries).toHaveLength(2);
    expect(deliveries.map((delivery) => delivery.contextId).every((id) => id === deliveries[0]!.contextId)).toBe(true);
    expect(deliveries[1]!.missingGuides).toEqual([]);
  });

  it("V-04f checks aliases and deduplicates a guide when none of its paths exists", async () => {
    const { setup, clone, harness } = await readySetup();
    const linked = await linkedTarget(setup);
    await addGuide(setup, linked, { path: "rules/old.md", kind: "rule", otherPaths: ["rules/current.md"] });
    await addGuide(setup, linked, { path: "rules/missing.md", kind: "rule", otherPaths: ["rules/missing-alias.md"] });
    await mkdir(join(clone, "rules"), { recursive: true });
    await writeFile(join(clone, "rules/current.md"), "# Rule\n");
    const result = await harness.caller.terminal.open(openInput(setup));
    const contextFile = await readFile(join(sessionFolder(harness.state, result.sessionId), "contexto/anexos/mapa-contexto.md"), "utf8");
    expect(contextFile).toContain("rules/missing.md (não encontrado nesta pasta)");
    const [delivery] = await setup.database.select().from(taskMapContextDeliveries);
    expect(delivery?.missingGuides).toEqual(["rules/missing.md"]);
  });
});

async function linkedTarget(setup: Awaited<ReturnType<typeof readySetup>>["setup"]) {
  const [source] = await setup.database.select().from(taskIssueSources).where(eq(taskIssueSources.taskId, setup.taskId));
  expect(source).toBeDefined();
  const [map] = await setup.database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
  const [entity] = await setup.database.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "API", state: "identified", codeRefs: [] }).returning();
  await setup.database.insert(taskMapLinks).values({ taskId: setup.taskId, mapId: map!.id, entityId: entity!.id, operation: "change", intent: "Alterar API", baseRevision: 0, createdByUserId: setup.ownerId, updatedByUserId: setup.ownerId });
  return { map: map!, entity: entity! };
}

async function addGuide(setup: Awaited<ReturnType<typeof readySetup>>["setup"], { map, entity }: Awaited<ReturnType<typeof linkedTarget>>, { path, kind, otherPaths = [] }: Guide) {
  await setup.database.insert(mapEntityGuides).values({ mapId: map.id, entityId: entity.id, kind, name: path.split("/").at(-1)!, path, otherPaths, createdByUserId: setup.ownerId });
}
