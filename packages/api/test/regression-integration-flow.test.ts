import { join } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createWorkBaseResolution, createWorkBaseService } from "../src/infra/workBaseComposition";
import { AbandonedIntegrations } from "../src/application/services/review/abandonedIntegrations";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";
import { BASE_CONTENT, CONFLICT_PATH, WORK_CONTENT, advanceBaseWith, conflictingWorld, regressionCycle } from "./regression-integration-support";

const COMBINED = "export const value = 'base and work';\n";
const report = `## Conflitos\n\n| Arquivo | Decisão | Motivo |\n| --- | --- | --- |\n| ${CONFLICT_PATH} | combinado | mantive as duas intenções |\n`;
afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); await cleanupTerminalFolders(); });
const finishedEvent = (result: string) => expect.stringMatching(new RegExp(`base_integration_finished .*result=${result} .*durationMs=\\d+`));

async function integrating() {
  const world = await conflictingWorld();
  const cycle = await regressionCycle(world);
  const scope = { taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id };
  const result = await createWorkBaseService(world.setup.database).integrate({ ...scope, round: 1 });
  const read = () => new DrizzleBaseIntegrationDao(world.setup.database).latest({ taskId: cycle.taskId, moment: "regression" });
  return { world, cycle, scope, result, read, content: () => readFile(join(world.worktree, CONFLICT_PATH), "utf8") };
}

describe("conflito com a base resolvido antes da rodada", () => {
  it("V-05e escreve as marcas na pasta e mantém o registro em resolução", async () => {
    const { result, read, content } = await integrating();
    expect(result.kind).toBe("conflict");
    expect(await content()).toContain("<<<<<<< ");
    expect(await read()).toMatchObject({ result: "resolving", files: [{ path: CONFLICT_PATH }] });
  });

  it("V-05f aceita a resolução, traz a base e lista só o que a sessão alterou", async () => {
    const info = vi.spyOn(console, "info");
    const { world, scope, read } = await integrating();
    const resolving = await read();
    expect(resolving).toMatchObject({ backupRef: `refs/flow-dev/integracao/${resolving!.id}/antes`, mergedTree: expect.stringMatching(/^[0-9a-f]{40}$/), finishedAt: null });
    await writeFile(join(world.worktree, CONFLICT_PATH), COMBINED);
    const completed = await createWorkBaseResolution(world.setup.database).complete({ ...scope, folder: "docs/specs/test", report });
    expect(completed.kind).toBe("ready");
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(world.baseSha);
    expect(await readFile(join(world.worktree, CONFLICT_PATH), "utf8")).toBe(COMBINED);
    expect(await read()).toMatchObject({ result: "resolved", extraFiles: [], files: [{ path: CONFLICT_PATH, decision: "combinado" }] });
    expect(git(world.worktree, ["show", "HEAD:apps/web/page.ts"])).toBe(BASE_CONTENT.trim());
    expect((await read())!.finishedAt).not.toBeNull();
    expect(info).toHaveBeenCalledWith(finishedEvent("resolved"));
  });

  it("V-05h devolve a pasta ao estado anterior quando a resolução é desfeita", async () => {
    const info = vi.spyOn(console, "info");
    const { world, scope, read, content } = await integrating();
    const head = git(world.worktree, ["rev-parse", "HEAD"]);
    expect(await createWorkBaseResolution(world.setup.database).restore({ ...scope, operatorId: world.setup.ownerId, failure: "parada" })).toBe(true);
    expect(await content()).toBe(WORK_CONTENT);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(head);
    expect(await read()).toMatchObject({ result: "failed", failure: "parada" });
    expect(info).toHaveBeenCalledWith(finishedEvent("failed"));
  });
});

describe("integração do começo ao fim do passo", () => {
  it("V-05r recusa antes de escrever quando a base sobrescreveria um arquivo ignorado", async () => {
    const world = await conflictingWorld();
    await writeFile(join(world.worktree, ".env"), "SECRET=local\n");
    await advanceBaseWith(world, ".env", "SECRET=base\n");
    const cycle = await regressionCycle(world);
    const result = await createWorkBaseService(world.setup.database).integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: 1 });
    expect(result).toMatchObject({ kind: "refused", reason: "A base sobrescreveria o arquivo ignorado .env." });
    expect(await readFile(join(world.worktree, ".env"), "utf8")).toBe("SECRET=local\n");
    expect(await readFile(join(world.worktree, CONFLICT_PATH), "utf8")).toBe(WORK_CONTENT);
  });

  it.each(["stopped", "failed"] as const)("V-05k V-05w restaura a pasta de um ciclo %s cuja sessão não escreve mais", async (state) => {
    const { world, cycle, read, content } = await integrating();
    await new DrizzleReviewCycleWorkerDao(world.setup.database).transition({ cycleId: cycle.id, revision: cycle.revision, next: { state, stepRole: "integrate", round: 1, stepStartedAt: null } });
    await new AbandonedIntegrations({ integrations: new DrizzleBaseIntegrationDao(world.setup.database), resolution: createWorkBaseResolution(world.setup.database), hostId: cycle.hostId }).run();
    expect(await content()).toBe(WORK_CONTENT);
    expect(await read()).toMatchObject({ result: "failed" });
  });

  it("não restaura enquanto a integração está em andamento", async () => {
    const { world, cycle, read, content } = await integrating();
    await new AbandonedIntegrations({ integrations: new DrizzleBaseIntegrationDao(world.setup.database), resolution: createWorkBaseResolution(world.setup.database), hostId: cycle.hostId }).run();
    expect(await content()).toContain("<<<<<<< ");
    expect(await read()).toMatchObject({ result: "resolving" });
  });
});
