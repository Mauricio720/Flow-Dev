import { afterEach, describe, expect, it } from "vitest";
import { composedStepWorld, seedStageCycle } from "./automation-composed-step-support";
import { automationRow } from "./automation-engine-support";
import { automatedReviewWorld, CORRECTED, expectNotices, REJECTED_TWICE } from "./automation-review-engine-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

describe("automation pauses", () => {
  it("V-04h does not resume an operator pause until the operator changes it", async () => {
    const world = await composedStepWorld({ state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana", stage: "review" });
    await seedStageCycle(world, { startedAt: new Date("2026-12-26T01:00:00Z"), endedAt: new Date("2026-12-26T02:00:00Z") });
    await world.step.run();
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ state: "paused", sequence: 0, revision: world.automation.revision });
    expect(await world.cycles()).toHaveLength(1);
    await world.resume();
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ state: "running", stage: "regression", sequence: 1 });
  });
});

const LIMIT_REASON = "A Revisão chegou ao limite de 1 rodadas sem aprovação";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation pauses with the real review engine", () => {
  it("V-04j gives one more round after resume and pauses again, with one notice for each pause", async () => {
    const world = await automatedReviewWorld(REJECTED_TWICE, CORRECTED, 1);
    await world.pausedWith("round_limit");
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", pauseReason: LIMIT_REASON });
    await world.tickUntil(async () => (await automationRow(world)).revision === paused.revision);
    const [first] = await expectNotices(world, [true]);
    expect(first).toMatchObject({ kind: "EV-29", refs: { automationId: paused.id }, content: { detail: LIMIT_REASON } });
    await world.resume();
    await expectNotices(world, [false]);
    await world.tickUntil(async () => (await world.cycles())[0]!.round === 2);
    await world.pausedWith("round_limit");
    expect((await world.cycles()).map(({ state, round }) => ({ state, round }))).toEqual([{ state: "failed", round: 2 }]);
    await expectNotices(world, [false, true]);
  });
});
