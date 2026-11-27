import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskTerminalEvents, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { assignedFixture, closeAssigned, resetAssigned, type AssignedFixture } from "./assigned-support";
import { seedActivityEvent, seedActivityWork } from "./assigned-activity-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

const firstProgress = async () => (await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 })).items[0]!.progress;
const activeItem = async (taskId: string) => (await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 })).items.find((item) => item.taskId === taskId)!;

describe("assignedIssues.active progress", () => {
  it("reports no route for claimed work that has not been planned", async () => {
    await f.caller(f.u1.id).claim(f.claimInput());
    expect(await firstProgress()).toEqual({ route: null, stage: "planning", stageState: "pending", tasks: null, session: null, review: null });
  });

  it("reports an open review and derives needsAnswer from the session for its step", async () => {
    const taskId = await seedActivityWork(f);
    const records = await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:00:00Z") });
    await f.database.update(taskReviewCycles).set({ round: 2, reviewSessionId: records.session.id }).where(eq(taskReviewCycles.id, records.review.id));
    await f.database.update(taskTerminalSessions).set({ status: "running" }).where(eq(taskTerminalSessions.id, records.session.id));
    expect((await activeItem(taskId)).progress).toMatchObject({ stage: "review", stageState: "current", review: { round: 2, state: "reviewing", reviewer: "codex", executor: "claude", needsAnswer: false } });
    await f.database.update(taskTerminalSessions).set({ status: "asking" }).where(eq(taskTerminalSessions.id, records.session.id));
    expect((await activeItem(taskId)).progress).toMatchObject({ stageState: "yours", review: { needsAnswer: true } });
  });

  it("uses the latest session for execution progress, including review sessions", async () => {
    const taskId = await seedActivityWork(f);
    const records = await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:00:00Z") });
    await f.database.update(taskReviewCycles).set({ state: "approved", endedAt: new Date("2026-11-27T17:01:00Z") }).where(eq(taskReviewCycles.id, records.review.id));
    await f.database.update(taskTerminalSessions).set({ status: "running" }).where(eq(taskTerminalSessions.id, records.session.id));
    expect((await activeItem(taskId)).progress).toMatchObject({ stage: "execution", stageState: "current", session: { agent: "claude", status: "running" }, review: null });
    await f.database.insert(taskTerminalSessions).values({ taskId, projectId: f.project.id, userId: f.u1.id, planningDecisionId: records.decision.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/latest", dirty: false, openedAt: new Date("2026-11-27T18:00:00Z"), status: "waiting", agent: "codex" });
    expect((await activeItem(taskId)).progress).toMatchObject({ stage: "execution", stageState: "yours", session: { agent: "codex", status: "waiting" } });
  });

  it("keeps message, event and failure content out of the response", async () => {
    const taskId = await seedActivityWork(f);
    const records = await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:00:00Z") });
    await f.database.update(taskTerminalEvents).set({ summary: "segredo-do-evento" }).where(eq(taskTerminalEvents.sessionId, records.session.id));
    await f.database.update(taskTerminalMessages).set({ content: "segredo-da-mensagem" }).where(eq(taskTerminalMessages.sessionId, records.session.id));
    await f.database.update(taskReviewCycles).set({ state: "failed", failure: "segredo-da-falha" }).where(eq(taskReviewCycles.id, records.review.id));
    const response = JSON.stringify(await f.caller(f.u1.id).active({ projectId: f.project.id, filter: "mine", limit: 20 }));
    for (const secret of ["segredo-do-evento", "segredo-da-mensagem", "segredo-da-falha"]) expect(response).not.toContain(secret);
  });

  it("ignores an approved review when a later session is active", async () => {
    const taskId = await seedActivityWork(f);
    const records = await seedActivityEvent(f, taskId, { occurredAt: new Date("2026-11-27T17:00:00Z") });
    await f.database.update(taskReviewCycles).set({ state: "approved", endedAt: new Date("2026-11-27T17:01:00Z") }).where(eq(taskReviewCycles.id, records.review.id));
    await f.database.update(taskTerminalSessions).set({ status: "running", openedAt: new Date("2026-11-27T18:00:00Z") }).where(eq(taskTerminalSessions.id, records.session.id));
    expect((await activeItem(taskId)).progress).toMatchObject({ stage: "execution", review: null, session: { status: "running" } });
  });
});
