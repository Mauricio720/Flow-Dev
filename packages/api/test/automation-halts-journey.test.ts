import { afterEach, describe, expect, it } from "vitest";
import { closeLiveWorld, DONE, liveConfig, liveWorld } from "./automation-live-support";
import { completeTask, leaveOpen } from "./plan-run-step-support";
import { sendMessage } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

const LIMIT: ScriptStep[] = [{ kind: "crash", detail: "You've hit your limit · resets 8:30pm", limit: true }];
const END_AGAIN: ScriptStep[] = [{ kind: "end_turn" }, { kind: "wait_message" }];
const UNFINISHED_TWICE = () => [...leaveOpen("01"), ...END_AGAIN, ...END_AGAIN, ...completeTask("01")];

afterEach(closeLiveWorld);

type World = Awaited<ReturnType<typeof liveWorld>>;
const retried = async (world: World) => (await world.history()).filter((event) => event.kind === "retried");

describe("automation halts with the scripted agent", () => {
  it("V-05c waits on an unfinished task without retrying and moves again once the session finishes it", async () => {
    const world = await liveWorld({ scripts: { plan_item: (index) => (index === 0 ? UNFINISHED_TWICE() : completeTask("02")) } });
    await world.start({ config: liveConfig });
    await world.pausedWith("plan_waiting");
    expect(await retried(world)).toEqual([]);
    const [session] = await world.sessions("plan_item");
    await sendMessage(world, session!.id, "termine a tarefa");
    await world.until(async () => (await world.sessions("plan_item")).length === 2);
    expect(await world.automation()).toMatchObject({ state: "running", pauseCode: null });
  });

  it("V-05d pauses at once when the review hits the usage limit, with the release time and no retry", async () => {
    const world = await liveWorld({ statuses: DONE, items: null, scripts: { review: () => LIMIT } });
    await world.start({ config: liveConfig });
    await world.pausedWith("usage_limit");
    expect(await world.automation()).toMatchObject({ stage: "review", stageRetries: 0, pauseReason: expect.stringContaining("Libera às 20:30") });
    expect(await retried(world)).toEqual([]);
  });
});
