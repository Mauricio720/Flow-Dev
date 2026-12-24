import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { reviewOpenRequestKey } from "../src/application/services/review/reviewRequestKeys";
import { qaExecutionPrompt } from "../src/application/services/review/cycleProfiles/qaPrompts";
import { qaCycleWorld, qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import { REPORT_PATH, blockedScript, reach, seedCaveatsCycle } from "./qa-cycle-actions-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa actions", () => {
  it("V-06c authorizes operators and rejects stale or invalid actions", async () => {
    const world = await qaCycleWorld();
    const qa = await seedCaveatsCycle(world);
    await world.setup.authorize(world.setup.readerId);
    const member = world.callerFor(world.setup.readerId).qa;
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: qa.id, revision: qa.revision };
    await expect(member.request({ ...scope, action: "accept" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const owner = world.callerFor(world.setup.ownerId).qa;
    await expect(owner.request({ ...scope, action: "fix" })).resolves.toEqual({ ok: true });
    await expect(owner.request({ ...scope, action: "accept" })).rejects.toMatchObject({ code: "CONFLICT", cause: { reason: "qa_cycle_changed" } });
    const stored = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, qa.id));
    expect(stored[0]).toMatchObject({ pendingAction: "fix", pendingBy: world.setup.ownerId, revision: 2 });
  });

  it("V-06a stops a running QA and closes its session", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await cycle(world);
    await cycle(world);
    const [before] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const requested = await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: before!.revision, action: "stop", by: world.setup.ownerId, at: world.clock.now() });
    expect(requested?.pendingAction).toBe("stop");
    await cycle(world);
    await cycle(world);
    const [stopped] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(stopped).toMatchObject({ state: "stopped", endedBy: world.setup.ownerId, pendingAction: null });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.status).toBe("ended");
  });

  it("V-06a accepts caveats and finishes the cycle", async () => {
    const world = await qaCycleWorkerWorld(() => [{ kind: "wait_message" }]);
    await world.setup.database.update(taskReviewCycles).set({ state: "caveats", stepRole: "qa", stepStartedAt: null }).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: world.qaCycle.id, number: 1, verdict: "caveats", reportPath: REPORT_PATH });
    const request = await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: world.qaCycle.revision, action: "accept", by: world.setup.ownerId, at: world.clock.now() });
    expect(request?.pendingAction).toBe("accept");
    await cycle(world);
    const [accepted] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    expect(accepted).toMatchObject({ state: "accepted", endedBy: world.setup.ownerId, pendingAction: null, round: 1 });
  });

  it.each([false, true])("V-06b retries a blocked first test with replacement=%s", async (replace) => {
    let launches = 0;
    const world = await qaCycleWorkerWorld(() => ++launches === 1 ? blockedScript() : [{ kind: "wait_message" }]);
    const failed = await reach(world, "failed");
    expect(failed).toMatchObject({ stepRole: "qa", round: 1, failure: "O QA não conseguiu testar: app indisponível" });
    expect(await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id))).toHaveLength(0);
    if (replace) await world.setup.database.update(taskTerminalSessions).set({ status: "ended", endedAt: world.clock.now() }).where(eq(taskTerminalSessions.id, failed.reviewSessionId!));
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: failed.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now() });
    await cycle(world);
    const [retried] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    expect(retried).toMatchObject({ state: "reviewing", stepRole: "qa", round: 1, attempt: replace ? 2 : 1, pendingAction: null });
    const prompt = qaExecutionPrompt({ folder: "docs/specs/login", round: 1, date: new Date("2026-11-23T00:00:00Z") });
    if (replace) {
      const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, retried!.reviewSessionId!));
      expect(session).toMatchObject({ purpose: "qa", requestKey: reviewOpenRequestKey({ cycleId: world.qaCycle.id, role: "qa", attempt: 2 }) });
      expect(session!.id).not.toBe(failed.reviewSessionId);
      expect(await world.harness.context.readPrompt(session!.id)).toBe(prompt);
    } else {
      expect(retried!.reviewSessionId).toBe(failed.reviewSessionId);
      expect(world.runtime.runnerOf(failed.reviewSessionId!).received.at(-1)).toBe(prompt);
      expect(await reach(world, "approved")).toMatchObject({ round: 1, pendingAction: null });
      const [round] = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id));
      expect(round).toMatchObject({ number: 1, verdict: "approved", reportPath: REPORT_PATH, reportVersionId: expect.any(String) });
    }
  });
});
