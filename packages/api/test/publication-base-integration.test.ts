import { rename } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { taskErrorMessage } from "../src/application/services/tasks/taskErrorMessage";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { publicationBaseWorld, type PublicationBaseWorld } from "./publication-base-real-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { githubOf } from "./worktree-support";

afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });

async function conflictingPublication() {
  const world = await publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
  await advanceBaseWith(world, "src/a.ts", BASE_CONTENT);
  return world;
}

async function expectNothingCreated(world: PublicationBaseWorld) {
  expect(await world.publications()).toEqual([]);
  expect(await world.sessions()).toEqual([]);
  expect(await world.file("src/a.ts")).toBe(WORK_CONTENT);
}

describe("publicação com a base conferida no servidor", () => {
  it("V-07a publica quando a base avançou em outro arquivo e a Regressão continua valendo", async () => {
    const world = await publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
    await advanceBaseWith(world, "apps/web/page.ts", BASE_CONTENT);
    const before = await createWorkCodeService(world.setup.database).current(world.scope);
    await expect(world.start()).resolves.toMatchObject({ state: "publishing" });
    expect(await world.sessions()).toHaveLength(1);
    expect(await world.latest("publication")).toMatchObject({ result: "current" });
    expect(await createWorkCodeService(world.setup.database).current(world.scope)).toBe(before);
  });

  it("V-07b recusa o conflito citando o arquivo, sem criar publicação nem sessão", async () => {
    const world = await conflictingPublication();
    await expect(world.start()).rejects.toMatchObject({ reason: "publication_base_conflict", fieldErrors: { files: "src/a.ts" } });
    await expectNothingCreated(world);
  });

  it("V-07c recusa o mesmo conflito com a Regressão aceita com quebras", async () => {
    const world = await conflictingPublication();
    await world.approveRegression("accepted");
    await expect(world.start()).rejects.toMatchObject({ reason: "publication_base_conflict", fieldErrors: { files: "src/a.ts" } });
    await expectNothingCreated(world);
  });

  it("V-07d recusa com o GitHub fora do ar e publica quando ele volta", async () => {
    const world = await publicationBaseWorld({ work: { "src/a.ts": WORK_CONTENT } });
    await rename(githubOf(world.clone), `${githubOf(world.clone)}.off`);
    await expect(world.start()).rejects.toMatchObject({ reason: "publication_base_unavailable" });
    expect(taskErrorMessage("publication_base_unavailable")).toBe("Não foi possível conferir a base. Tente de novo.");
    await expectNothingCreated(world);
    await rename(`${githubOf(world.clone)}.off`, githubOf(world.clone));
    await expect(world.start()).resolves.toMatchObject({ state: "publishing" });
  });
});
