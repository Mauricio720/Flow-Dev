import { afterEach, describe, expect, it } from "vitest";
import { END, HELD, decisionTable } from "./regression-integration-agent-support";
import { integrationWorld, type IntegrationWorld, type IntegrationWorldOptions } from "./regression-integration-world-support";
import { accountSetup } from "./limit-accounts-support";
import { LIMIT_AT_START, LIMIT_IN_TURN } from "./session-limit-switch-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const TABLE = decisionTable([["src/a.ts", "combinado", "mantive as duas"]]);
const RESOLVED = { "src/a.ts": "export const value = 'base and work';\n" };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function accountWorld(options: IntegrationWorldOptions, enabled: boolean) {
  const world = await integrationWorld(options);
  const accounts = await accountSetup(world.setup as never, { enabled });
  world.worker = world.build({ accountGate: accounts.gate });
  return { world, accounts };
}

const executionStatuses = async (world: IntegrationWorld) => (await world.executions()).map((session) => session.status);

describe("limite de uso durante a resolução", () => {
  it.each([["no meio do turno", LIMIT_IN_TURN], ["na abertura", LIMIT_AT_START]])("V-05o continua a integração em outra conta quando o limite chega %s", async (_label, limit) => {
    const { world, accounts } = await accountWorld({ execute: (index) => index === 0 ? limit : [...HELD, ...END] }, true);
    await world.until(async () => (await world.executions()).length === 2 && !(await executionStatuses(world)).includes("opening"));
    await world.tick(2);
    const executions = await world.executions();
    const first = executions.find((session) => !session.continuesSessionId);
    const successor = executions.find((session) => session.continuesSessionId);
    expect(successor).toMatchObject({ continuesSessionId: first!.id, agentAccountId: accounts.trabalho.id });
    expect(await world.current()).toMatchObject({ state: "executing", stepRole: "integrate", executeSessionId: successor!.id, failure: null });
    expect(await world.records()).toMatchObject([{ result: "resolving" }]);
    await world.resolveAsAgent(successor!.id, RESOLVED, TABLE);
    await world.stateIs("approved");
    expect(await world.records()).toMatchObject([{ result: "resolved" }]);
  });

  it.each([["no meio do turno", LIMIT_IN_TURN], ["na abertura", LIMIT_AT_START]])("V-05p falha com o texto do limite e restaura a pasta quando não há outra conta e o limite chega %s", async (_label, limit) => {
    const { world } = await accountWorld({ execute: () => limit }, false);
    await world.stateIs("failed", "integrate");
    await world.tick(2);
    expect((await world.current()).failure).toContain("Limite de uso da conta Pessoal atingido");
    expect(await world.executions()).toHaveLength(1);
    expect(await world.records()).toMatchObject([{ result: "failed" }]);
    expect(await world.file("src/a.ts")).toBe("export const value = 'work';\n");
    expect(world.snapshot().status).toBe("?? src/a.ts");
  });
});
