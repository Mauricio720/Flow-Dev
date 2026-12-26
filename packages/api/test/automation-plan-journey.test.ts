import { access } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { DONE, liveConfig, liveWorld, QA_AGENTS } from "./automation-live-support";
import { PULL_REQUEST_URL, regressionTurn, REGRESSION_FIX } from "./automation-live-scripts";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const TICKS_IN_TEN_SECONDS = 10;
const SONNET = { agent: "claude" as const, model: "sonnet", effort: "high" };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation plan journey", () => {
  it("V-03b V-09e runs execution, review, QA, regression and publication in order with a single notice", async () => {
    const world = await liveWorld();
    await world.start({ config: { ...liveConfig, qa: QA_AGENTS } });
    const stages: string[] = [];
    await world.until(async () => {
      const { stage, state } = await world.automation();
      if (stages.at(-1) !== stage) stages.push(stage);
      return state === "completed";
    });
    expect(stages).toEqual(["execution", "review", "qa", "regression", "publication"]);
    expect((await world.cycles()).map(({ kind, state }) => [kind, state])).toEqual([["review", "accepted"], ["qa", "approved"], ["regression", "approved"]]);
    const [publication, ...others] = await world.publications();
    expect(others).toEqual([]);
    expect(publication).toMatchObject({ state: "opened", prUrl: PULL_REQUEST_URL, baseBranch: "development", agent: "claude", model: "opus", effort: "max" });
    expect(await world.automation()).toMatchObject({ state: "completed", publicationId: publication!.id });
    expect(await world.history()).toContainEqual({ kind: "accepted", stage: "review", round: 1 });
    await world.ticks(3);
    expect(await world.inbox()).toEqual(["EV-11"]);
    await expect(access(world.worktree)).resolves.toBeUndefined();
  });

  it("V-03a accepts the approved review and starts the regression with its model within 10 s, without QA", async () => {
    const world = await liveWorld({ statuses: DONE, items: null });
    await world.start({ config: { ...liveConfig, regression: { ...liveConfig.regression, runner: SONNET } } });
    await world.until(async () => (await world.cycles("review"))[0]?.state === "approved");
    await world.ticks(1);
    expect((await world.cycles("review"))[0]).toMatchObject({ state: "accepted" });
    await world.ticks(TICKS_IN_TEN_SECONDS - 1);
    expect(await world.cycles("qa")).toEqual([]);
    expect(await world.cycles("regression")).toMatchObject([{ reviewerModel: "sonnet", reviewerEffort: "high", executorModel: "opus" }]);
  });

  it("V-03c asks for the fix of a regression breakage by itself and publishes after round 2", async () => {
    const regression = () => [...regressionTurn(1, "quebras"), ...regressionTurn(2, "aprovada")];
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { regression, regression_execute: () => REGRESSION_FIX } });
    await world.start({ config: liveConfig });
    await world.completed();
    expect(await world.cycles("regression")).toMatchObject([{ state: "approved", round: 2 }]);
    expect(await world.history()).toContainEqual({ kind: "fix_requested", stage: "regression", round: 1 });
    expect(await world.publications()).toMatchObject([{ state: "opened" }]);
  });
});
