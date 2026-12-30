import { afterEach, describe, expect, it } from "vitest";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { END, HELD, approvedTurn, decisionTable, integrationTurn } from "./regression-integration-agent-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { integrationWorld } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";

const COMBINED = "export const value = 'base and work';\n";
const resolved = integrationTurn({ "src/a.ts": COMBINED, "src/extra.ts": "export {};\n" }, decisionTable([["src/a.ts", "combinado", "mantive as duas"]]));

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("conflito antes da rodada com worker, Postgres e git", () => {
  it("V-05e abre uma sessão do agente de correção com os dois arquivos, sem pedir aprovação", async () => {
    const world = await integrationWorld({ conflicts: ["src/a.ts", "src/b.ts"] });
    await world.stateIs("executing", "integrate");
    await world.tick(2);
    const sessions = await world.sessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ purpose: "regression_execute", agent: "claude", model: "sonnet" });
    const prompt = world.runtime.starts[0]!.prompt;
    expect(prompt).toContain("- src/a.ts");
    expect(prompt).toContain("- src/b.ts");
    expect(await world.requests()).toEqual([]);
  });

  it("V-05f registra decisão e motivo, traz a base e começa a rodada sozinho com o código resolvido", async () => {
    const world = await integrationWorld({ execute: () => resolved, run: () => approvedTurn(1) });
    await world.stateIs("approved");
    const [record] = await world.records();
    expect(record).toMatchObject({ result: "resolved", baseSha: world.baseSha, files: [{ path: "src/a.ts", decision: "combinado", reason: "mantive as duas" }], extraFiles: ["src/extra.ts"] });
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(world.baseSha);
    expect(await world.file("src/a.ts")).toBe(COMBINED);
    const tree = await createWorkCodeService(world.setup.database).current({ taskId: world.setup.taskId, projectId: world.setup.project.id });
    expect((await world.current()).codeTree).toBe(tree);
    expect((await world.read()).code).toBe("current");
  });

  it("V-05t mantém a rodada 1 sem veredito nem execução depois de resolver o conflito", async () => {
    const world = await integrationWorld({ execute: () => resolved, run: () => [...HELD, ...approvedTurn(1), ...END] });
    await world.stateIs("reviewing", "regression");
    await world.until(async () => (await world.sessions()).length === 2);
    expect(await world.current()).toMatchObject({ round: 1 });
    expect(await world.rounds()).toEqual([]);
    const run = (await world.sessions()).find((session) => session.purpose === "regression")!;
    await world.send(run.id, "pode rodar");
    await world.stateIs("approved");
    expect(await world.current()).toMatchObject({ round: 1 });
    expect(await world.rounds()).toMatchObject([{ number: 1, verdict: "approved", executedAt: null }]);
  });

  it("V-05r falha citando o arquivo ignorado, sem sessão e com a pasta intacta", async () => {
    const world = await integrationWorld();
    await world.put(".env", "SECRET=local\n");
    await advanceBaseWith(world, ".env", "SECRET=base\n");
    const before = world.snapshot();
    await world.stateIs("failed", "integrate");
    expect((await world.current()).failure).toBe("A base sobrescreveria o arquivo ignorado .env.");
    expect(await world.sessions()).toEqual([]);
    expect(await world.file(".env")).toBe("SECRET=local\n");
    expect(await world.file("src/a.ts")).toBe(WORK_CONTENT);
    expect(await world.file("src/a.ts")).not.toBe(BASE_CONTENT);
    expect(world.snapshot()).toEqual(before);
  });
});
