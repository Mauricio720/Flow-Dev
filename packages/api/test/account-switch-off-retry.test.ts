import { afterEach, describe, expect, it, vi } from "vitest";
import { cycle } from "./session-worker-support";
import { openInput, cleanupTerminalFolders } from "./terminal-support";
import { planSessions, runRow } from "./plan-run-step-support";
import { LIMIT_THEN_COMPLETE, planRunWithAccounts, tickUntilDone } from "./account-switch-continuity-support";
import { reviewCycleWithAccounts } from "./review-switch-support";
import { request, row, tickUntil } from "./review-cycle-sessions-support";
import { userMessagesOf } from "./review-cycle-rounds-support";
import { closeTaskFixture } from "./task-api-support";

const SWITCH_OFF = { enabled: false, percents: [100, 40, 85] } as const;

afterEach(async () => {
  vi.restoreAllMocks();
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("retry actions with the switch turned off", () => {
  it("V-10b Continuar on the plan reopens the item in the chosen account and never creates a successor", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWithAccounts(LIMIT_THEN_COMPLETE, { ...SWITCH_OFF });
    await world.start();
    expect(await tickUntilDone(world, async () => (await planSessions(world))[0]?.status === "interrupted")).toBe(true);
    for (let tick = 0; tick < 3; tick += 1) await cycle(world);
    expect((await runRow(world)).state).toBe("paused");
    const [interrupted] = await planSessions(world);
    const purpose = { kind: "plan_item", planItemId: interrupted!.planItemId };
    const { sessionId } = await world.harness.caller.terminal.open({ ...openInput(world.setup, { allowAdditional: false }), purpose } as never);
    for (let tick = 0; tick < 3; tick += 1) await cycle(world);
    const sessions = await planSessions(world);
    expect(sessions.find((session) => session.id === sessionId)).toMatchObject({ agentAccountId: world.pessoal.id, continuesSessionId: null });
    expect(sessions.every((session) => session.agentAccountId === world.pessoal.id && session.continuesSessionId === null)).toBe(true);
  });

  it("V-10b Tentar de novo on the review stays in the chosen account and never creates a successor", async () => {
    const world = await reviewCycleWithAccounts({ ...SWITCH_OFF });
    await tickUntil(world, (current) => current.state === "failed");
    const failedSessions = await world.sessions();
    expect(failedSessions).toHaveLength(1);
    expect(failedSessions[0]).toMatchObject({ status: "interrupted", agentAccountId: world.pessoal.id });
    const interrupted = failedSessions[0]!;
    const before = await userMessagesOf(world, interrupted.id);
    await request(world, "retry");
    for (let step = 0; step < 4; step += 1) await world.advance();
    expect((await row(world)).state).not.toBe("failed");
    expect(await userMessagesOf(world, interrupted.id)).toHaveLength(before.length + 1);
    const sessions = await world.sessions();
    expect(sessions.map((session) => session.id)).toEqual([interrupted.id]);
    expect(sessions[0]).toMatchObject({ agentAccountId: world.pessoal.id, continuesSessionId: null });
  });
});
