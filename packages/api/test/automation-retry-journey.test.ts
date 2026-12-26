import { afterEach, describe, expect, it } from "vitest";
import { closeLiveWorld, DONE, liveConfig, liveWorld, QA_AGENTS } from "./automation-live-support";
import { ASK, blockedPublication, CRASH, END, QUESTION, reviewTurn } from "./automation-live-scripts";

const READY = { statuses: DONE, items: null };
const crashing = (purpose: "review" | "qa" | "regression") => ({ ...READY, scripts: { [purpose]: () => CRASH }, resume: { [purpose]: () => CRASH } });
const STAGE_CONFIG = { review: liveConfig, qa: { ...liveConfig, review: { ...liveConfig.review }, qa: QA_AGENTS }, regression: liveConfig };

afterEach(closeLiveWorld);

type World = Awaited<ReturnType<typeof liveWorld>>;
const retried = async (world: World) => (await world.history()).filter((event) => event.kind === "retried").map((event) => event.stage);

describe("automation retries with the scripted agent", () => {
  it("V-05a retries a crashed regression once and then pauses", async () => {
    const world = await liveWorld(crashing("regression"));
    await world.start({ config: liveConfig });
    await world.pausedWith("stage_failed");
    await world.ticks(3);
    expect(await retried(world)).toEqual(["regression"]);
    expect(await world.cycles("regression")).toHaveLength(1);
  });

  it.each(["review", "qa"] as const)("V-05b retries a crashed %s once, pauses, and resume gives one more retry", async (stage) => {
    const world = await liveWorld(crashing(stage));
    await world.start({ config: STAGE_CONFIG[stage] });
    await world.pausedWith("stage_failed");
    expect(await retried(world)).toEqual([stage]);
    await world.control("resume");
    await world.until(async () => (await retried(world)).length === 2);
    await world.pausedWith("stage_failed");
    expect(await retried(world)).toEqual([stage, stage]);
  });

  it("V-05e keeps running while the review waits for an answer and goes on after it", async () => {
    const world = await liveWorld({ ...READY, scripts: { review: () => [ASK, ...reviewTurn("001", "aprovada")] } });
    await world.start({ config: liveConfig });
    await world.until(async () => (await world.inbox()).includes("EV-02"));
    await world.ticks(3);
    const [session] = await world.sessions("review");
    const view = (await world.controller.get(world.actor, world.scope)).automation!;
    expect(view).toMatchObject({ state: "running", needsAnswer: true, sessionId: session!.id });
    expect(await world.pauses()).toEqual([]);
    const [request] = await world.requests();
    await world.harness.caller.session.answerQuestion({ ...world.scope, requestId: request!.id, answers: { [QUESTION]: { labels: ["Entrar"] } } });
    await world.until(async () => (await world.cycles("regression")).length === 1);
    expect((await world.cycles("review"))[0]).toMatchObject({ state: "accepted" });
  });

  it("V-05f opens a second publication after a blocked one and pauses with the second reason", async () => {
    const publish = (index: number) => blockedPublication(index === 0 ? "Push recusado" : "Sem permissão no repositório");
    const world = await liveWorld({ ...READY, scripts: { publish, review: () => [...reviewTurn("001", "aprovada"), ...END] } });
    await world.start({ config: liveConfig });
    await world.pausedWith("stage_failed");
    await world.ticks(3);
    const publications = await world.publications();
    expect(publications.map(({ state, reason }) => [state, reason])).toEqual([["blocked", "Push recusado"], ["blocked", "Sem permissão no repositório"]]);
    expect(new Set(publications.map((row) => row.requestKey)).size).toBe(2);
    expect(await world.automation()).toMatchObject({ stage: "publication", pauseReason: expect.stringContaining("Sem permissão no repositório") });
  });
});
