import { access } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { notificationInbox } from "../src/infra/database/schema";
import { HELD, decisionTable, integrationTurn } from "./regression-integration-agent-support";
import { advanceBaseWith } from "./regression-integration-support";
import { integrationWorld } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { git } from "./worktree-support";

const QUESTION = "Qual valor manter?";
const ASK = { kind: "ask" as const, questions: [{ question: QUESTION, header: "Valor", multiSelect: false, options: [{ label: "Base", description: "o novo" }, { label: "Trabalho", description: "o seu" }] }] };
const resolved = integrationTurn({ "src/a.ts": "export const value = 'base and work';\n" }, decisionTable([["src/a.ts", "combinado", "respondida pela operadora"]]));

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("pergunta e leitura durante a resolução com worker, Postgres e git", () => {
  it("V-05g mantém a integração aberta, avisa a pergunta e termina depois da resposta", async () => {
    const world = await integrationWorld({ execute: () => [ASK, ...resolved] });
    await world.until(async () => (await world.requests()).length === 1);
    const [request] = await world.requests();
    expect(await world.records()).toMatchObject([{ result: "resolving" }]);
    expect(await world.read()).toMatchObject({ state: "executing", stepRole: "integrate", needsAnswer: true });
    const inbox = await world.setup.database.select().from(notificationInbox);
    expect(inbox.filter((row) => row.kind === "EV-02")).toMatchObject([{ refs: { requestId: request!.id } }]);
    const [session] = await world.sessions();
    await world.harness.caller.session.answerQuestion({ projectId: world.setup.project.id, taskId: world.setup.taskId, requestId: request!.id, answers: { [QUESTION]: { labels: ["Base"] } } });
    await world.stateIs("approved");
    expect(await world.records()).toMatchObject([{ result: "resolved" }]);
    expect((await world.read()).needsAnswer).toBe(false);
  });

  it("V-05q usa a base do início quando a base avança durante a resolução", async () => {
    const world = await integrationWorld({ execute: () => [...HELD, ...resolved] });
    await world.stateIs("executing", "integrate");
    await world.until(async () => (await world.sessions()).length === 1);
    const later = await advanceBaseWith(world, "src/later.ts", "export const later = true;\n");
    await world.send((await world.sessions())[0]!.id, "pode resolver");
    await world.stateIs("approved");
    expect(await world.records()).toMatchObject([{ result: "resolved", baseSha: world.baseSha }]);
    expect(git(world.worktree, ["rev-parse", "HEAD"])).toBe(world.baseSha);
    expect(later).not.toBe(world.baseSha);
    await expect(access(join(world.worktree, "src/later.ts"))).rejects.toThrow();
  });

  it("V-05v lê a integração em andamento com os arquivos, o papel integrate e a sessão", async () => {
    const world = await integrationWorld({ conflicts: ["src/a.ts", "src/b.ts"] });
    await world.until(async () => (await world.sessions()).length === 1);
    const cycle = await world.read();
    expect(cycle).toMatchObject({ state: "executing", stepRole: "integrate", needsAnswer: false, sessions: { execute: (await world.sessions())[0]!.id } });
    expect(cycle.integration).toMatchObject({ result: "resolving", baseBranch: "master", baseSha: world.baseSha, files: [{ path: "src/a.ts", decision: null }, { path: "src/b.ts", decision: null }] });
  });
});
