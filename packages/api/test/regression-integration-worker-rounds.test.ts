import { afterEach, describe, expect, it } from "vitest";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { FIX_TURN, HELD, approvedTurn, blockedTurn, brokenTurn } from "./regression-integration-agent-support";
import { BASE_CONTENT, advanceBaseWith } from "./regression-integration-support";
import { integrationWorld, type IntegrationWorld } from "./regression-integration-world-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const PAGE = "apps/web/page.ts";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function expectRoundOverAdvancedBase(world: IntegrationWorld, round: number) {
  expect(await world.current()).toMatchObject({ state: "approved", round });
  expect(await world.file(PAGE)).toBe(BASE_CONTENT);
  expect((await world.records()).map((record) => [record.result, record.round])).toEqual([["current", 1], ["integrated", round]]);
  const tree = await createWorkCodeService(world.setup.database).current({ taskId: world.setup.taskId, projectId: world.setup.project.id });
  expect((await world.current()).codeTree).toBe(tree);
}

describe("base que avança entre rodadas", () => {
  it("V-05c integra a base que avançou durante a correção antes de rodar a rodada 2", async () => {
    const world = await integrationWorld({ conflicts: [], run: () => [...brokenTurn(1), ...approvedTurn(2)], execute: () => [...HELD, ...FIX_TURN] });
    await world.until(async () => (await world.rounds()).length === 1 && (await world.current()).state !== "reviewing");
    await world.request("fix");
    await world.until(async () => (await world.executions()).length === 1);
    await world.tick(2);
    await advanceBaseWith(world, PAGE, BASE_CONTENT);
    expect(await world.file(PAGE)).not.toBe(BASE_CONTENT);
    await world.send((await world.executions())[0]!.id, "pode corrigir");
    await world.stateIs("approved");
    await expectRoundOverAdvancedBase(world, 2);
  });

  it("V-05d integra a base que avançou antes de repetir a rodada que falhou", async () => {
    const world = await integrationWorld({ conflicts: [], run: () => [...blockedTurn("sem banco"), ...approvedTurn(1)] });
    await world.stateIs("failed", "regression");
    await world.tick(2);
    await advanceBaseWith(world, PAGE, BASE_CONTENT);
    await world.request("retry");
    await world.stateIs("approved");
    await expectRoundOverAdvancedBase(world, 1);
    expect(await world.sessions()).toHaveLength(1);
  });
});
