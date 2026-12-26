import { afterEach, describe, expect, it } from "vitest";
import { closeLiveWorld, DONE, liveConfig, liveWorld, QA_AGENTS } from "./automation-live-support";
import { ASK, END, QA_FIX, QA_PLAN, qaRound, regressionTurn, reviewTurn } from "./automation-live-scripts";

const CAVEATS = { statuses: DONE, items: null, scripts: { review: () => reviewTurn("001", "ressalvas") } };
const FAILING_ROUNDS = () => [...QA_PLAN, ...[1, 2, 3, 4].flatMap((round) => qaRound(round, "execute"))];
const QA_LIMIT_REASON = "O QA chegou ao limite de 3 rodadas sem aprovação";

afterEach(closeLiveWorld);

describe("automation pauses followed by the operator decision on the stage", () => {
  it("V-04h V-09f pauses on caveats with one notice and moves on after the operator accepts, without resume", async () => {
    const world = await liveWorld(CAVEATS);
    await world.start({ config: liveConfig });
    await world.pausedWith("caveats");
    await world.ticks(5);
    const paused = await world.automation();
    expect(await world.pauses()).toMatchObject([{ kind: "EV-29", content: { detail: paused.pauseReason } }]);
    expect(await world.cycles("regression")).toEqual([]);
    await world.stageRequest("review", "accept");
    await world.until(async () => (await world.cycles("regression")).length === 1);
    expect(await world.automation()).toMatchObject({ state: "running", stage: "regression", pauseCode: null });
  });

  it.each([3, 1])("V-04i accepts the caveats by itself and starts the next stage with limit %s", async (roundLimit) => {
    const world = await liveWorld(CAVEATS);
    await world.start({ config: { ...liveConfig, roundLimit, acceptCaveats: true } });
    await world.until(async () => (await world.cycles("regression")).length === 1);
    expect(await world.history()).toContainEqual({ kind: "accepted", stage: "review", round: 1 });
    expect(await world.automation()).toMatchObject({ state: "running", pauseCode: null });
    expect(await world.pauses()).toEqual([]);
  });

  it("V-04j pauses a QA failed in round 3 of 3 and moves again after the operator tries again", async () => {
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { qa: FAILING_ROUNDS, qa_execute: () => [...QA_FIX, ...QA_FIX, ...QA_FIX] } });
    await world.start({ config: { ...liveConfig, qa: QA_AGENTS } });
    await world.pausedWith("round_limit");
    expect(await world.automation()).toMatchObject({ pauseReason: QA_LIMIT_REASON, stage: "qa" });
    await world.stageRequest("qa", "retry");
    await world.until(async () => (await world.automation()).state === "running");
    expect(await world.automation()).toMatchObject({ pauseCode: null, stage: "qa" });
  });

  it("V-04j never fixes a regression breakage at the limit and moves again after the operator asks", async () => {
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { regression: () => regressionTurn(1, "quebras"), regression_execute: () => END } });
    await world.start({ config: { ...liveConfig, roundLimit: 1 } });
    await world.pausedWith("round_limit");
    await world.ticks(3);
    expect(await world.sessions("regression_execute")).toEqual([]);
    await world.stageRequest("regression", "fix");
    await world.until(async () => (await world.automation()).state === "running");
    expect(await world.automation()).toMatchObject({ pauseCode: null, stage: "regression" });
  });

  it("V-09f records no pause notice for the operator pause and EV-02 for a question", async () => {
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { review: () => [ASK, ...END] } });
    await world.start({ config: liveConfig });
    await world.until(async () => (await world.inbox()).includes("EV-02"));
    await world.control("pause");
    await world.ticks(3);
    expect(await world.pauses()).toEqual([]);
  });
});
