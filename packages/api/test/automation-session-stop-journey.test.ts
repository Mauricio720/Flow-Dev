import { afterEach, describe, expect, it } from "vitest";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { closeLiveWorld, DONE, liveConfig, liveWorld, QA_AGENTS } from "./automation-live-support";
import { blockedPublication, regressionTurn, reviewTurn } from "./automation-live-scripts";
import { HOLD } from "./plan-run-step-support";

const ENOUGH_TICKS = 6;
const ONE_SECOND_MS = 1000;
const QA_CONFIG = { ...liveConfig, qa: QA_AGENTS };
const reviewAsksFix = { review: () => reviewTurn("001", "execute"), review_execute: () => HOLD };
const regressionBreaks = { regression: () => regressionTurn(1, "quebras"), regression_execute: () => HOLD };

const CASES = [
  { purpose: "review", stage: "review", label: "Você parou a Revisão", scripts: { review: () => HOLD } },
  { purpose: "review_execute", stage: "review", label: "Você parou a Revisão", scripts: reviewAsksFix },
  { purpose: "qa", stage: "qa", label: "Você parou o QA", scripts: { qa: () => HOLD } },
  { purpose: "regression", stage: "regression", label: "Você parou a Regressão", scripts: { regression: () => HOLD } },
  { purpose: "regression_execute", stage: "regression", label: "Você parou a Regressão", scripts: regressionBreaks },
  { purpose: "publish", stage: "publication", label: "Você parou a Publicação", scripts: { publish: () => HOLD } },
];

afterEach(closeLiveWorld);

async function heldStage({ purpose, stage, scripts }: (typeof CASES)[number]) {
  const world = await liveWorld({ statuses: DONE, items: null, scripts });
  await world.start({ config: stage === "qa" ? QA_CONFIG : liveConfig });
  await world.sessionHeld(purpose);
  const [session] = await world.sessions(purpose);
  return { world, scope: { ...world.scope, sessionId: session!.id } };
}

describe("automation when the operator stops the session of a stage", () => {
  it.each(CASES)("V-05g pauses without a retry when the $purpose session is ended, and resume starts it again", async (values) => {
    const { world, scope } = await heldStage(values);
    await world.harness.caller.session.end(scope);
    await world.ticks(ENOUGH_TICKS);
    expect(await world.automation()).toMatchObject({ state: "paused", stage: values.stage, pauseCode: "stage_stopped", pauseReason: values.label });
    expect(await world.sessions(values.purpose)).toHaveLength(1);
    expect((await world.history()).filter((event) => event.kind === "retried")).toEqual([]);
    await world.control("resume");
    await world.until(async () => (await world.sessions(values.purpose)).length === 2);
    await world.ticks(2);
    expect(await world.automation()).toMatchObject({ state: "running", pauseCode: null });
  });

  it("V-05g pauses when the operator interrupts the review, and resume continues it", async () => {
    const { world, scope } = await heldStage(CASES[0]!);
    await new DrizzleSessionControlDao(world.setup.database).requestInterrupt(scope.sessionId, new Date(world.clock.now().getTime() + ONE_SECOND_MS));
    await world.ticks(ENOUGH_TICKS);
    expect(await world.automation()).toMatchObject({ state: "paused", stage: "review", pauseCode: "stage_stopped", pauseReason: "Você parou a Revisão" });
    await world.control("resume");
    await world.ticks(ENOUGH_TICKS);
    expect(await world.automation()).toMatchObject({ state: "running", pauseCode: null });
    expect((await world.cycles("review")).map((cycle) => cycle.state)).toEqual(["reviewing"]);
  });

  it("V-05f keeps the blocked publication reason when the session was not stopped by the operator", async () => {
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { publish: () => blockedPublication("Push recusado") } });
    await world.start({ config: liveConfig });
    await world.pausedWith("stage_failed");
    expect(await world.publications()).toHaveLength(2);
  });
});
