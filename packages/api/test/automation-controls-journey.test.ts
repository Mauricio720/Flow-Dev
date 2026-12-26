import { afterEach, describe, expect, it } from "vitest";
import { closeLiveWorld, DONE, held, liveConfig, liveWorld } from "./automation-live-support";
import { regressionTurn, reviewTurn } from "./automation-live-scripts";
import { completeTask } from "./plan-run-step-support";

const HELD_REVIEW = { statuses: DONE, items: null, scripts: { review: () => held(reviewTurn("001", "aprovada")) } };
const SONNET = { agent: "claude" as const, model: "sonnet", effort: "high" };

afterEach(closeLiveWorld);

type World = Awaited<ReturnType<typeof liveWorld>>;
const update = async (world: World, config: typeof liveConfig) => world.controller.update(world.actor, { ...world.scope, revision: (await world.automation()).revision, config });

describe("automation controls while a stage is working", () => {
  it("V-06i lets the paused review finish without accepting it, and resume carries on", async () => {
    const world = await liveWorld(HELD_REVIEW);
    await world.start({ config: liveConfig });
    await world.sessionHeld("review");
    await world.control("pause");
    await world.release("review");
    await world.until(async () => (await world.cycles("review"))[0]?.state === "approved");
    await world.ticks(3);
    expect((await world.cycles()).map(({ kind, state }) => [kind, state])).toEqual([["review", "approved"]]);
    expect(await world.automation()).toMatchObject({ state: "paused", pauseCode: "operator" });
    await world.control("resume");
    await world.until(async () => (await world.cycles("regression")).length === 1);
    expect((await world.cycles("review"))[0]).toMatchObject({ state: "accepted" });
  });

  it("V-06j finishes session 1 of 2 after pause, starts session 2 only after resume", async () => {
    const world = await liveWorld({ scripts: { plan_item: (index) => held(completeTask(`0${index + 1}`)) } });
    await world.start({ config: liveConfig });
    await world.sessionHeld("plan_item");
    await world.control("pause");
    await world.release("plan_item");
    await world.ticks(6);
    expect(await world.sessions("plan_item")).toHaveLength(1);
    await world.control("resume");
    await world.until(async () => (await world.sessions("plan_item")).length === 2);
  });

  it("V-06k starts the regression with the model and limit changed during the review", async () => {
    const world = await liveWorld(HELD_REVIEW);
    await world.start({ config: liveConfig });
    await world.sessionHeld("review");
    await update(world, { ...liveConfig, roundLimit: 5, regression: { ...liveConfig.regression, runner: SONNET } });
    expect((await world.automation()).stageRules).toMatchObject({ roundLimit: 3 });
    await world.release("review");
    await world.until(async () => (await world.cycles("regression")).length === 1);
    expect((await world.cycles("regression"))[0]).toMatchObject({ reviewerModel: "sonnet" });
    expect((await world.automation()).stageRules).toMatchObject({ roundLimit: 5 });
  });

  it("V-06k lets the cancelled regression finish and starts nothing after it", async () => {
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { regression: () => held(regressionTurn(1, "aprovada")) } });
    await world.start({ config: liveConfig });
    await world.sessionHeld("regression");
    await world.control("cancel");
    await world.release("regression");
    await world.until(async () => (await world.cycles("regression"))[0]?.state === "approved");
    await world.ticks(5);
    expect(await world.publications()).toEqual([]);
    expect(await world.automation()).toMatchObject({ state: "cancelled" });
  });
});
