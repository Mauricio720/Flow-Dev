import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskOperations, taskPlanningDecisions, taskReviewCycles, taskRouteSwitches, taskSessionPlans, taskTerminalEvents, taskTerminalMessages, taskTerminalSessions, taskWorktreeChoices } from "../src/infra/database/schema";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityEvent, seedActivityWork } from "./assigned-activity-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

const base = (hour: number, minute = 0) => new Date(`2026-11-27T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`);

async function assertActivity(f: AssignedFixture, taskId: string, time: Date) {
  const result = await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 });
  expect(result.items.find((item) => item.taskId === taskId)?.lastActivityAt).toBe(time.toISOString());
}

function activityUpdates(f: AssignedFixture, taskId: string, records: Awaited<ReturnType<typeof seedActivityEvent>>) {
  const sessionId = records.session.id;
  const decisionId = records.decision.id;
  return [
    (at: Date) => f.database.update(taskOperations).set({ createdAt: at }).where(eq(taskOperations.id, records.operationId)),
    (at: Date) => f.database.update(taskOperations).set({ updatedAt: at }).where(eq(taskOperations.id, records.operationId)),
    (at: Date) => f.database.update(taskPlanningDecisions).set({ status: "approved", approvedByUserId: f.u1.id, approvedAt: at }).where(eq(taskPlanningDecisions.id, decisionId)),
    (at: Date) => f.database.update(taskRouteSwitches).set({ proposedAt: at }).where(eq(taskRouteSwitches.planningDecisionId, decisionId)),
    (at: Date) => f.database.update(taskRouteSwitches).set({ status: "confirmed", decidedByUserId: f.u1.id, decidedAt: at, decisionRequestKey: crypto.randomUUID() }).where(eq(taskRouteSwitches.planningDecisionId, decisionId)),
    (at: Date) => f.database.update(taskWorktreeChoices).set({ chosenAt: at }).where(eq(taskWorktreeChoices.taskId, taskId)),
    (at: Date) => f.database.update(taskArtifactVersions).set({ capturedAt: at }).where(eq(taskArtifactVersions.artifactId, records.artifactId)),
    (at: Date) => f.database.update(taskSessionPlans).set({ updatedAt: at }).where(eq(taskSessionPlans.taskId, taskId)),
    (at: Date) => f.database.update(taskTerminalSessions).set({ openedAt: at }).where(eq(taskTerminalSessions.id, sessionId)),
    (at: Date) => f.database.update(taskTerminalSessions).set({ startedAt: at }).where(eq(taskTerminalSessions.id, sessionId)),
    (at: Date) => f.database.update(taskTerminalSessions).set({ launchFailedAt: at }).where(eq(taskTerminalSessions.id, sessionId)),
    (at: Date) => f.database.update(taskTerminalSessions).set({ endedAt: at }).where(eq(taskTerminalSessions.id, sessionId)),
    (at: Date) => f.database.update(taskTerminalEvents).set({ occurredAt: at }).where(eq(taskTerminalEvents.sessionId, sessionId)),
    (at: Date) => f.database.update(taskTerminalMessages).set({ occurredAt: at }).where(eq(taskTerminalMessages.sessionId, sessionId)),
    (at: Date) => f.database.update(taskReviewCycles).set({ startedAt: at }).where(eq(taskReviewCycles.taskId, taskId)),
    (at: Date) => f.database.update(taskReviewCycles).set({ updatedAt: at }).where(eq(taskReviewCycles.taskId, taskId)),
    (at: Date) => f.database.update(taskReviewCycles).set({ endedAt: at }).where(eq(taskReviewCycles.taskId, taskId)),
  ];
}

async function proveActivitySources(f: AssignedFixture, taskId: string, records: Awaited<ReturnType<typeof seedActivityEvent>>) {
  for (const [index, update] of activityUpdates(f, taskId, records).entries()) {
    const at = base(20, index + 1);
    await update(at);
    await assertActivity(f, taskId, at);
  }
}

describe("assigned work activity", () => {
  it("uses the claim timestamp when the work has no later activity", async () => {
    const taskId = await seedActivityWork(f);
    const page = await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 });
    expect(page.items.find((item) => item.taskId === taskId)?.lastActivityAt).toBe("2026-11-25T13:57:00.000Z");
  });

  it("counts a planning decision timestamp after the session event", async () => {
    const taskId = await seedActivityWork(f);
    await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T12:00:00Z"), signalsAt: new Date("2026-11-27T19:10:00Z"), decisionAt: new Date("2026-11-27T13:00:00Z") });
    await assertActivity(f, taskId, new Date("2026-11-27T13:00:00.000Z"));
  });

  it("uses a terminal event and ignores later session pulses and captures", async () => {
    const taskId = await seedActivityWork(f);
    const records = await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:10:00Z"), signalsAt: new Date("2026-11-27T19:10:00Z") });
    await assertActivity(f, taskId, new Date("2026-11-27T17:10:00.000Z"));
    await proveActivitySources(f, taskId, records);
  });

  it("ignores the update timestamp and heartbeat of an active plan operation", async () => {
    const taskId = await seedActivityWork(f);
    await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T10:00:00Z"), signalsAt: new Date("2026-11-27T12:00:00Z"), runningPlan: true });
    await assertActivity(f, taskId, new Date("2026-11-27T10:00:00.000Z"));
  });
});
