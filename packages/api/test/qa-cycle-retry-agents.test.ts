import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { agentAccounts, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";

const REPORT_PATH = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const SONNET = { agent: "claude", model: "sonnet", effort: "high" } as const;

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa retry with another agent", () => {
  it("opens the failed execution again in a new session with the chosen model", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepRole: "qa" }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: world.qaCycle.id, number: 1, verdict: "caveats", reportPath: REPORT_PATH });
    const dao = new DrizzleReviewCycleDao(world.setup.database);
    await dao.requestAction({ cycleId: world.qaCycle.id, revision: world.qaCycle.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [before] = await world.setup.database.update(taskReviewCycles).set({ state: "failed", failure: "Limite atingido" }).where(eq(taskReviewCycles.id, world.qaCycle.id)).returning();
    const agents = { reviewer: { agent: before!.reviewerAgent, model: before!.reviewerModel, effort: before!.reviewerEffort } as never, executor: SONNET, clearReviewSession: false, clearExecuteSession: true };
    await dao.requestAction({ cycleId: world.qaCycle.id, revision: before!.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now(), agents });
    await cycle(world);
    const [retried] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const [replacement] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, retried!.executeSessionId!));
    expect(retried).toMatchObject({ state: "executing", stepRole: "execute", executorModel: "sonnet", reviewSessionId: before!.reviewSessionId });
    expect(retried!.executeSessionId).not.toBe(before!.executeSessionId);
    expect(replacement).toMatchObject({ purpose: "qa_execute", agent: "claude", model: "sonnet", effort: "high" });
  });
  it("opens a new session on retry when the work's account changed after the old one hit its limit", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepRole: "qa" }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: world.qaCycle.id, number: 1, verdict: "caveats", reportPath: REPORT_PATH });
    const dao = new DrizzleReviewCycleDao(world.setup.database);
    await dao.requestAction({ cycleId: world.qaCycle.id, revision: world.qaCycle.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [limited] = await world.setup.database.insert(agentAccounts).values({ ownerUserId: world.setup.ownerId, hostId: world.worker.hostId, provider: "claude", label: "Conta no limite", status: "logged_in" }).returning();
    const [before] = await world.setup.database.update(taskReviewCycles).set({ state: "failed", failure: "Limite atingido" }).where(eq(taskReviewCycles.id, world.qaCycle.id)).returning();
    await world.setup.database.update(taskTerminalSessions).set({ agentAccountId: limited!.id, status: "interrupted" }).where(eq(taskTerminalSessions.id, before!.executeSessionId!));
    await dao.requestAction({ cycleId: world.qaCycle.id, revision: before!.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [retried] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const [replacement] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, retried!.executeSessionId!));
    expect(retried).toMatchObject({ state: "executing", stepRole: "execute" });
    expect(retried!.executeSessionId).not.toBe(before!.executeSessionId);
    expect(replacement).toMatchObject({ purpose: "qa_execute", agentAccountId: null });
  });
});
