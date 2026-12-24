import { afterEach, describe, expect, it, vi } from "vitest";
import { cycle, messagesOf } from "./session-worker-support";
import { eq } from "drizzle-orm";
import { taskReviewFixBatches, taskTerminalSessions } from "../src/infra/database/schema";
import { fixBatchWithAccounts } from "./fix-batch-switch-support";
import { tickUntil } from "./review-cycle-sessions-support";
import { qaCycleWithAccounts } from "./qa-switch-support";
import { reviewCycleWithAccounts } from "./review-switch-support";
import { planSessions, runRow } from "./plan-run-step-support";
import { LIMIT_THEN_COMPLETE, planRunWithAccounts, tickUntilDone } from "./account-switch-continuity-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

const SETTLE_TICKS = 6;
const QA_TICKS = 10;

afterEach(async () => {
  vi.restoreAllMocks();
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("work continuity after an account switch", () => {
  it("V-05a keeps the plan run going on the successor session and finishes the plan", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWithAccounts(LIMIT_THEN_COMPLETE);
    await world.start();
    expect(await tickUntilDone(world, async () => (await runRow(world)).state === "completed")).toBe(true);
    const [firstItem, secondItem] = world.plan.items;
    const sessions = await planSessions(world);
    const original = sessions.find((session) => session.planItemId === firstItem!.id && session.continuesSessionId === null);
    const successor = sessions.find((session) => session.continuesSessionId === original!.id);
    expect(sessions.map((session) => session.planItemId).sort()).toEqual([firstItem!.id, firstItem!.id, secondItem!.id].sort());
    expect(successor).toMatchObject({ planItemId: firstItem!.id, agentAccountId: world.trabalho.id });
    expect(original).toMatchObject({ status: "ended", agentAccountId: world.pessoal.id });
  });
});

describe("review cycle continuity after an account switch", () => {
  it("V-05b keeps the review cycle going on the successor session instead of failing it", async () => {
    const world = await reviewCycleWithAccounts();
    await cycle(world.worker);
    for (let step = 0; step < SETTLE_TICKS; step += 1) await world.advance();
    const cycleRow = await world.row();
    const sessions = await world.sessions();
    const original = sessions.find((session) => session.id === world.reviewSessions[0])!;
    const successor = sessions.find((session) => session.continuesSessionId === original.id);
    expect(successor).toMatchObject({ agentAccountId: world.trabalho.id, purpose: "review" });
    expect(cycleRow.state).not.toBe("failed");
    expect(cycleRow.reviewSessionId).toBe(successor!.id);
    expect(cycleRow).toMatchObject({ stepRole: "execute", round: 1 });
  });
});

describe("QA cycle continuity after an account switch", () => {
  it("V-05c keeps the QA cycle going on the successor session and approves it", async () => {
    const world = await qaCycleWithAccounts();
    for (let step = 0; step < QA_TICKS; step += 1) await world.advance();
    const sessions = await world.sessions();
    const original = sessions.find((session) => session.id === world.opened[0])!;
    const successor = sessions.find((session) => session.continuesSessionId === original.id);
    expect(successor).toMatchObject({ agentAccountId: world.trabalho.id, purpose: "qa" });
    expect(await world.row()).toMatchObject({ state: "approved", reviewSessionId: successor!.id });
  });
});

describe("fix batch continuity after an account switch", () => {
  it("V-05d keeps the fix batch going on the successor session and reaches the next review", async () => {
    const world = await fixBatchWithAccounts();
    expect(await tickUntil(world, (current) => current.state === "reviewing" && current.round === 2)).toBeTruthy();
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id));
    const successor = sessions.find((session) => session.continuesSessionId === world.executions[0]);
    expect(successor).toMatchObject({ agentAccountId: world.trabalho.id, purpose: "review_execute" });
    const [batch] = await world.setup.database.select().from(taskReviewFixBatches).where(eq(taskReviewFixBatches.cycleId, world.reviewCycle.id));
    expect(batch).toMatchObject({ state: "done", sessionId: successor!.id });
  });
});

describe("switch turned off", () => {
  it("V-10b leaves the limit as today: the session is interrupted with the release time and no successor appears", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWithAccounts(LIMIT_THEN_COMPLETE, { enabled: false });
    await world.start();
    expect(await tickUntilDone(world, async () => (await planSessions(world))[0]?.status === "interrupted")).toBe(true);
    for (let tick = 0; tick < 3; tick += 1) await cycle(world);
    const sessions = await planSessions(world);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ status: "interrupted", continuesSessionId: null });
    const notes = (await messagesOf(world, sessions[0]!.id)).filter((row) => row.role === "system").map((row) => row.content);
    expect(notes.join("\n")).toContain("Libera às 20:30");
    expect((await runRow(world)).state).not.toBe("completed");
  });
});
