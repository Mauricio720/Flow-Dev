import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskIssueClaims } from "../src/infra/database/schema";
import { END, HELD, STAGE_PATH, blockedTurn, decisionTable, write } from "./regression-integration-agent-support";
import { integrationWorld, type IntegrationWorld, type IntegrationWorldOptions } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const PENDING = { "src/pending.ts": "export const pending = true;\n" };
const TABLE = decisionTable([["src/a.ts", "combinado", "mantive as duas"]]);
const MARKS_LEFT = [...HELD, write("src/created.ts", "export {};\n"), { kind: "write_file" as const, path: "sem-caminho.md", pathFromPrompt: "relatorio: ", content: TABLE }, { kind: "write_file" as const, path: STAGE_PATH, valueFromPrompt: "relatorio: ", content: "etapa: integrada\nrelatorio: {{value}}\n" }, ...END];

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function heldWorld(options: IntegrationWorldOptions = {}) {
  const world = await integrationWorld({ pending: PENDING, ...options });
  await world.until(async () => (await world.sessions()).length === 1);
  return { world, session: (await world.sessions())[0]! };
}

async function expectRestored(world: IntegrationWorld) {
  expect(await world.file("src/a.ts")).toBe("export const value = 'work';\n");
  expect(await world.file("src/pending.ts")).toBe(PENDING["src/pending.ts"]);
  expect(await world.file("apps/web/page.ts")).toBe("export {};\n");
  expect(world.snapshot().status.split("\n").sort()).toEqual(["?? src/a.ts", "?? src/pending.ts"]);
  expect(await world.records()).toMatchObject([{ result: "failed" }]);
}

describe("falha, parada e perda do trabalho durante a resolução", () => {
  it("V-05h falha citando o arquivo com marcas e devolve a pasta, sem o arquivo criado e com o removido", async () => {
    const { world, session } = await heldWorld({ execute: () => MARKS_LEFT });
    await world.remove("src/pending.ts");
    await world.send(session.id, "pode terminar");
    await world.stateIs("failed", "integrate");
    expect((await world.current()).failure).toContain("src/a.ts");
    await world.tick(2);
    await expectRestored(world);
  });

  it("V-05i tenta de novo, refaz a integração e começa a rodada 1 depois de resolvida", async () => {
    const script = [...MARKS_LEFT, { kind: "wait_message" as const }, ...END];
    const { world, session } = await heldWorld({ execute: () => script });
    await world.send(session.id, "pode terminar");
    await world.stateIs("failed", "integrate");
    await world.tick(2);
    await world.request("retry");
    await world.stateIs("executing", "integrate");
    await world.tick(2);
    expect((await world.records()).map((record) => record.result)).toEqual(["failed", "resolving"]);
    expect(await world.file("src/a.ts")).toContain("<<<<<<< ");
    await world.resolveAsAgent(session.id, { "src/a.ts": "export const value = 'base and work';\n" }, TABLE);
    await world.stateIs("approved");
    expect(await world.current()).toMatchObject({ round: 1 });
    expect((await world.records()).map((record) => record.result)).toEqual(["failed", "resolved"]);
    expect(await world.executions()).toHaveLength(1);
  });

  it("V-05k encerra a sessão, restaura a pasta e deixa o ciclo parado", async () => {
    const { world } = await heldWorld();
    await world.request("stop");
    await world.until(async () => (await world.records())[0]!.result === "failed");
    expect(await world.current()).toMatchObject({ state: "stopped" });
    expect((await world.sessions())[0]).toMatchObject({ status: "ended" });
    await expectRestored(world);
  });

  it("V-05l para o ciclo e restaura a pasta quando a operadora perde o trabalho", async () => {
    const { world } = await heldWorld();
    await world.setup.database.delete(taskIssueClaims).where(eq(taskIssueClaims.taskId, world.setup.taskId));
    await world.until(async () => (await world.records())[0]!.result === "failed");
    expect(await world.current()).toMatchObject({ state: "stopped", stopReason: "Você não opera mais este trabalho." });
    expect((await world.records())[0]!.failure).not.toContain("não pôde ser restaurada");
    await expectRestored(world);
  });

  it("V-05s falha com o motivo da sessão bloqueada e restaura a pasta", async () => {
    const { world } = await heldWorld({ execute: () => blockedTurn("o gerador do lock não roda") });
    await world.stateIs("failed", "integrate");
    await world.tick(2);
    expect((await world.current()).failure).toBe("o gerador do lock não roda");
    await expectRestored(world);
  });

  it("V-05w falha e restaura quando a sessão é encerrada sem gravar a etapa", async () => {
    const { world, session } = await heldWorld();
    await world.harness.caller.session.end({ projectId: world.setup.project.id, taskId: world.setup.taskId, sessionId: session.id });
    await world.stateIs("failed", "integrate");
    await world.tick(2);
    await expectRestored(world);
  });
});
