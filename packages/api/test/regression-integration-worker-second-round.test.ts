import { afterEach, describe, expect, it } from "vitest";
import { FIX_TURN, HELD, approvedTurn, brokenTurn, decisionTable, integrationTurn, write } from "./regression-integration-agent-support";
import { BASE_CONTENT, WORK_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { integrationWorld, type IntegrationWorld } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

const COMBINED = "export const value = 'base and work';\n";
const FIRST_TABLE = decisionTable([["src/a.ts", "combinado", "mantive as duas"]]);
const SECOND_TABLE = decisionTable([["src/b.ts", "base", "a base já resolve"]]);
const ANSWER_SECOND: ScriptStep[] = [{ kind: "wait_message" }, { kind: "end_turn" }, { kind: "wait_message" }];
const run = () => [...brokenTurn(1), ...approvedTurn(2)];

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function fixHeld(world: IntegrationWorld) {
  await world.until(async () => (await world.rounds()).length === 1 && (await world.current()).state !== "reviewing");
  await world.request("fix");
  await world.until(async () => (await world.current()).stepRole === "execute");
  await world.tick(2);
  await advanceBaseWith(world, "src/b.ts", BASE_CONTENT);
  await world.send((await world.executions())[0]!.id, "pode corrigir");
  await world.until(async () => (await world.current()).stepRole === "integrate");
  await world.tick(2);
}

describe("conflito na segunda rodada", () => {
  it("V-05u pede a resolução à sessão de correção e só roda a rodada 2 depois de resolvida", async () => {
    const world = await integrationWorld({ conflicts: [], run, execute: () => [...HELD, write("src/b.ts", WORK_CONTENT), ...FIX_TURN, ...ANSWER_SECOND] });
    await fixHeld(world);
    const [correction] = await world.executions();
    const suite = (await world.sessions()).find((session) => session.purpose === "regression")!;
    expect(await world.current()).toMatchObject({ state: "executing", round: 2, executeSessionId: correction!.id });
    expect((await world.messagesTo(correction!.id)).at(-1)!.content).toContain("- src/b.ts");
    expect(await world.messagesTo(suite.id)).toEqual([]);
    await world.resolveAsAgent(correction!.id, { "src/b.ts": COMBINED }, SECOND_TABLE);
    await world.stateIs("approved");
    expect(await world.messagesTo(suite.id)).toHaveLength(1);
    expect(await world.rounds()).toMatchObject([{ number: 1, verdict: "caveats" }, { number: 2, verdict: "approved" }]);
    expect(await world.executions()).toHaveLength(1);
  });

  it("V-05x traz em cada rodada a sua integração, com arquivos, motivos e arquivos extras", async () => {
    const first = integrationTurn({ "src/a.ts": COMBINED, "src/extra.ts": "export {};\n" }, FIRST_TABLE);
    const world = await integrationWorld({ run, execute: () => [...first, ...HELD, write("src/b.ts", WORK_CONTENT), ...FIX_TURN, ...ANSWER_SECOND] });
    await fixHeld(world);
    await world.resolveAsAgent((await world.executions())[0]!.id, { "src/b.ts": COMBINED, "src/second-extra.ts": "export {};\n" }, SECOND_TABLE);
    await world.stateIs("approved");
    const view = await world.read();
    const rounds = [...view.rounds].sort((first, second) => first.number - second.number);
    expect(rounds.map((round) => ({ number: round.number, result: round.integration?.result, files: round.integration?.files }))).toEqual([
      { number: 1, result: "resolved", files: [{ path: "src/a.ts", decision: "combinado", reason: "mantive as duas" }] },
      { number: 2, result: "resolved", files: [{ path: "src/b.ts", decision: "base", reason: "a base já resolve" }] },
    ]);
    expect(rounds[0]!.integration!.extraFiles).toEqual(["src/extra.ts"]);
    expect(rounds[1]!.integration!.extraFiles).toContain("src/second-extra.ts");
    expect(rounds[1]!.integration!.extraFiles).not.toContain("src/extra.ts");
    expect(view.integration).toEqual(rounds[1]!.integration);
  });
});
