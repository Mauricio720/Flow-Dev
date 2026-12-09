import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { taskPlanningDecisions, taskPublications, taskReviewCycles, taskTerminalRequests, taskTerminalSessions } from "../src/infra/database/schema";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const cycleValues = (setup: Awaited<ReturnType<typeof publishedTask>>, state: string) => ({ taskId: setup.taskId, projectId: setup.project.id, hostId: "qa-host", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "codex", executorModel: "codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, kind: "qa", state });
const delivery = (kind: string, taskId: string, refs: Record<string, unknown>, channel: "email" | "telegram" = "email") => ({ id: crypto.randomUUID(), userId: crypto.randomUUID(), taskId, projectId: null, channel, kind, occurrenceKey: kind, refs, content: {}, state: "pending", dueAt: new Date(), attempts: 0, nextAttemptAt: new Date(), sentAt: null, providerId: null, discardReason: null, lastError: null, createdAt: new Date("2026-11-30T12:00:00Z") });

describe("notification relevance by channel", () => {
  it("cancels QA notices after their verdict changes and QA approval when publication starts", async () => {
    const setup = await publishedTask();
    try {
      const approved = (await setup.database.insert(taskReviewCycles).values(cycleValues(setup, "approved")).returning())[0]!;
      await setup.database.update(taskReviewCycles).set({ state: "accepted" }).where(eq(taskReviewCycles.id, approved.id));
      const caveats = (await setup.database.insert(taskReviewCycles).values(cycleValues(setup, "caveats")).returning())[0]!;
      await setup.database.update(taskReviewCycles).set({ state: "stopped" }).where(eq(taskReviewCycles.id, caveats.id));
      const failed = (await setup.database.insert(taskReviewCycles).values(cycleValues(setup, "failed")).returning())[0]!;
      await setup.database.update(taskReviewCycles).set({ state: "stopped" }).where(eq(taskReviewCycles.id, failed.id));
      await setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, approved.id));
      const dao = createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database));
      expect(await dao.isStillRelevant(delivery("EV-17", setup.taskId, { cycleId: approved.id }))).toBe(true);
      await setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "publish", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "sonnet", effort: "high", branch: "feature", baseBranch: "main", issueReference: "closes", state: "publishing" });
      expect(await dao.isStillRelevant(delivery("EV-17", setup.taskId, { cycleId: approved.id }))).toBe(false);
      expect(await dao.isStillRelevant(delivery("EV-18", setup.taskId, { cycleId: caveats.id }))).toBe(false);
      expect(await dao.isStillRelevant(delivery("EV-19", setup.taskId, { cycleId: failed.id }))).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("cancels interruption and limit notices after a newer session or continuation", async () => {
    const setup = await publishedTask();
    try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const openedAt = new Date("2026-11-30T12:00:00Z");
      const values = { taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/work", dirty: false, openedAt };
      const [interrupted] = await setup.database.insert(taskTerminalSessions).values({ ...values, requestKey: crypto.randomUUID(), status: "interrupted" }).returning();
      const [limited] = await setup.database.insert(taskTerminalSessions).values({ ...values, requestKey: crypto.randomUUID(), status: "ended" }).returning();
      const dao = createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database));
      expect(await dao.isStillRelevant(delivery("EV-21", setup.taskId, { sessionId: interrupted!.id }))).toBe(true);
      expect(await dao.isStillRelevant(delivery("EV-20", setup.taskId, { sessionId: limited!.id }))).toBe(true);
      await setup.database.insert(taskTerminalSessions).values({ ...values, requestKey: crypto.randomUUID(), status: "asking", openedAt: new Date(openedAt.getTime() + 1_000) });
      expect(await dao.isStillRelevant(delivery("EV-21", setup.taskId, { sessionId: interrupted!.id }))).toBe(false);
      await setup.database.update(taskTerminalSessions).set({ status: "asking" }).where(eq(taskTerminalSessions.id, limited!.id));
      expect(await dao.isStillRelevant(delivery("EV-20", setup.taskId, { sessionId: limited!.id }))).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("keeps a usage limit notice for a session stopped by a crash or at launch until it is continued", async () => {
    const setup = await publishedTask();
    try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const [session] = await setup.database.insert(taskTerminalSessions).values({ taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/work", dirty: false, status: "interrupted" }).returning();
      const dao = createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database));
      const limit = delivery("EV-20", setup.taskId, { sessionId: session!.id });
      expect(await dao.isStillRelevant(limit)).toBe(true);
      await setup.database.update(taskTerminalSessions).set({ status: "launch_failed" }).where(eq(taskTerminalSessions.id, session!.id));
      expect(await dao.isStillRelevant(limit)).toBe(true);
      await setup.database.update(taskTerminalSessions).set({ status: "running" }).where(eq(taskTerminalSessions.id, session!.id));
      expect(await dao.isStillRelevant(limit)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("checks the Telegram question request while email keeps the session rule", async () => {
    const setup = await publishedTask();
    try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const [session] = await setup.database.insert(taskTerminalSessions).values({ taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/work", dirty: false, status: "asking" }).returning();
      const [first] = await setup.database.insert(taskTerminalRequests).values({ sessionId: session!.id, kind: "question", toolUseId: "question-a", payload: { questions: [] } }).returning();
      const [second] = await setup.database.insert(taskTerminalRequests).values({ sessionId: session!.id, kind: "question", toolUseId: "question-b", payload: { questions: [] } }).returning();
      const dao = createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database));
      await setup.database.update(taskTerminalRequests).set({ status: "answered" }).where(eq(taskTerminalRequests.id, first!.id));
      const firstTelegram = { ...delivery("EV-02", setup.taskId, { sessionId: session!.id, requestId: first!.id }, "telegram"), content: { detail: { kind: "question" } } };
      expect(await dao.isStillRelevant(firstTelegram)).toBe(false);
      expect(await dao.isStillRelevant(delivery("EV-02", setup.taskId, { sessionId: session!.id, requestId: first!.id }, "email"))).toBe(true);
      const secondTelegram = { ...delivery("EV-02", setup.taskId, { sessionId: session!.id, requestId: second!.id }, "telegram"), content: { detail: { kind: "question" } } };
      expect(await dao.isStillRelevant(secondTelegram)).toBe(true);
      await setup.database.update(taskTerminalRequests).set({ status: "answered" }).where(eq(taskTerminalRequests.id, second!.id));
      expect(await dao.isStillRelevant(secondTelegram)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
});
