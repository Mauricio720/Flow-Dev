import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { automationRow, historyOf, planAutomationWorld, userMessagesOf } from "./automation-engine-support";
import { directStepWorld } from "./automation-direct-step-support";
import { controllers } from "./automation-world-support";
import { HOLD, runRow } from "./plan-run-step-support";
import { cycle } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const CONTINUATION = expect.stringContaining("a sessão foi interrompida");
const LIMIT = { kind: "crash" as const, detail: "You've hit your limit · resets 8:30pm", limit: true as const };
const RETRIED = { kind: "retried", stage: "execution", round: null };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("automation execution retry", () => {
  it("V-08i asks the session service to continue an interrupted direct execution", async () => {
    const world = await directStepWorld({ status: "interrupted" });
    await world.step.run();
    expect(await userMessagesOf(world, world.session.id)).toEqual([CONTINUATION]);
    expect(await automationRow(world)).toMatchObject({ state: "running", stage: "execution", stageRetries: 1, sequence: 1 });
    expect(await historyOf(world)).toEqual([RETRIED]);
  });
});

describe("automation execution retry with the real session services", () => {
  it("V-05c resumes a plan run that failed to open and pauses on the second failure", async () => {
    const world = await planAutomationWorld(HOLD);
    const failOpening = async () => world.setup.database.update(taskTerminalSessions).set({ status: "launch_failed", launchError: "o Claude Code não respondeu", launchFailedAt: new Date(), startedAt: null }).where(eq(taskTerminalSessions.id, (await world.sessions()).at(-1)!.id));
    await cycle(world);
    await failOpening();
    await cycle(world);
    expect(await runRow(world)).toMatchObject({ state: "running", resumeCount: 1 });
    await cycle(world);
    expect(await world.sessions()).toHaveLength(2);
    await failOpening();
    await cycle(world);
    await cycle(world);
    expect(await automationRow(world)).toMatchObject({ state: "paused", pauseCode: "stage_failed", pauseReason: "A Sessão 1 falhou ao abrir: o Claude Code não respondeu." });
    expect(await world.sessions()).toHaveLength(2);
    expect((await historyOf(world)).filter((event) => event.kind === "retried")).toEqual([RETRIED]);
  });

  it("V-05d sends one continuation to an interrupted plan session and pauses on the second interruption", async () => {
    const world = await planAutomationWorld([{ kind: "crash" }], [{ kind: "crash" }]);
    for (let tick = 0; tick < 5; tick += 1) await cycle(world);
    const [session] = await world.sessions();
    expect(await userMessagesOf(world, session!.id)).toEqual([CONTINUATION]);
    expect(world.runtime.resumes).toMatchObject([{ sessionId: session!.id, firstMessage: CONTINUATION }]);
    expect(await automationRow(world)).toMatchObject({ state: "paused", pauseCode: "stage_failed", stageRetries: 1 });
    expect(await world.sessions()).toHaveLength(1);
  });

  it("V-05d pauses at once on a plan usage limit, with the release time, and resume opens a new session", async () => {
    const world = await planAutomationWorld([LIMIT]);
    for (let tick = 0; tick < 3; tick += 1) await cycle(world);
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", pauseCode: "usage_limit", pauseReason: expect.stringContaining("Libera às 20:30") });
    expect(await userMessagesOf(world, (await world.sessions())[0]!.id)).toEqual([]);
    await cycle(world);
    expect((await automationRow(world)).revision).toBe(paused.revision);
    world.rescript(HOLD);
    const shared = controllers(world);
    await shared.controller.resume(shared.actor, { ...shared.scope, revision: paused.revision });
    await cycle(world);
    await cycle(world);
    expect(await automationRow(world)).toMatchObject({ state: "running", pauseCode: null });
    expect(await world.sessions()).toHaveLength(2);
  });

  it("V-08i continues an interrupted direct execution once and then pauses without looping", async () => {
    const world = await directStepWorld({ status: "interrupted" });
    await world.step.run();
    await world.step.run();
    expect(await userMessagesOf(world, world.session.id)).toEqual([CONTINUATION]);
    await world.deliver();
    await world.step.run();
    const paused = await automationRow(world);
    expect(paused).toMatchObject({ state: "paused", pauseCode: "stage_failed", pauseReason: "Não foi possível concluir a Execução." });
    await world.step.run();
    expect((await automationRow(world)).revision).toBe(paused.revision);
  });
});
