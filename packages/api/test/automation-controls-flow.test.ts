import { afterEach, describe, expect, it, vi } from "vitest";
import { automationRow } from "./automation-engine-support";
import { composedStepWorld, seedStageCycle } from "./automation-composed-step-support";
import { automatedReviewWorld, CORRECTED, expectNotices } from "./automation-review-engine-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

describe("automation control flow", () => {
  it("V-04h resumes a system pause after its stage is accepted", async () => {
    const world = await composedStepWorld({ state: "paused", pauseCode: "caveats", pauseReason: "A Revisão terminou com ressalvas", stage: "review" });
    await seedStageCycle(world, { startedAt: new Date("2026-12-26T01:00:00Z"), endedAt: new Date("2026-12-26T02:00:00Z") });
    await world.step.run();
    expect(await automationRow(world)).toMatchObject({ state: "running", stage: "review", stageRetries: 0, pauseCode: null, revision: world.automation.revision + 1 });
  });
});

afterEach(async () => { vi.unstubAllEnvs(); await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation resume with the real review engine", () => {
  it("V-05g starts the review again after the operator stopped it, and pauses on a second stop", async () => {
    const world = await automatedReviewWorld([{ kind: "wait_message" }], CORRECTED, 3);
    const stop = async () => {
      const cycle = (await world.cycles()).at(-1)!;
      await world.service.request({ taskId: world.setup.taskId, cycleId: cycle.id, revision: cycle.revision, action: "stop", by: world.setup.ownerId, at: new Date() });
      await world.pausedWith("stage_stopped");
    };
    await stop();
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", pauseReason: "Você parou a Revisão", sequence: 0 });
    await world.resume();
    await world.tickUntil(async () => (await world.cycles()).length === 2);
    expect(await automationRow(world)).toMatchObject({ state: "running", stage: "review", pauseCode: null });
    await stop();
    expect((await world.cycles()).map((cycle) => cycle.state)).toEqual(["stopped", "stopped"]);
    await expectNotices(world, [false, true]);
  });

  it("V-05g takes over a regression opened by hand during the pause without opening another", async () => {
    const world = await composedStepWorld({ state: "paused", pauseCode: "operator", pauseReason: "Pausada por Ana", stage: "review" });
    await seedStageCycle(world, { startedAt: new Date("2026-12-26T01:00:00Z"), endedAt: new Date("2026-12-26T02:00:00Z") });
    await seedStageCycle(world, { kind: "regression", stepRole: "regression", state: "executing" });
    await world.resume();
    await world.step.run();
    const adopted = await automationRow(world);
    expect(adopted).toMatchObject({ state: "running", stage: "regression", sequence: 0 });
    await world.step.run();
    expect((await automationRow(world)).revision).toBe(adopted.revision);
    expect(await world.cycles()).toHaveLength(2);
  });
});
