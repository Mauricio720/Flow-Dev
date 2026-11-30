import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { notificationDeliveries, taskPlanningDecisions, taskPublications, taskReviewCycles, taskSessionPlanRuns, taskSessionPlans, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { publishedTask, seedPlanOperation, seedReview } from "./planning-support";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const cycleValues = (setup: Awaited<ReturnType<typeof publishedTask>>, state: string) => ({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, state });

describe("notification relevance for completed and failure events", () => {
  it("cancels direct execution after review begins and review approval after acceptance", async () => {
    const setup = await publishedTask(); try {
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const direct = { kind: "EV-09", taskId: setup.taskId, createdAt: new Date("2026-11-30T12:00:00Z"), refs: { sessionId: crypto.randomUUID() } } as never;
      expect(await dao.isStillRelevant(direct)).toBe(true);
      await setup.database.insert(taskReviewCycles).values({ ...cycleValues(setup, "reviewing"), startedAt: new Date("2026-11-30T12:01:00Z") });
      expect(await dao.isStillRelevant(direct)).toBe(false);
      const [cycle] = await setup.database.select().from(taskReviewCycles);
      await setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, cycle.id));
      const approval = { kind: "EV-10", taskId: setup.taskId, refs: { cycleId: cycle.id } } as never;
      expect(await dao.isStillRelevant(approval)).toBe(true);
      await setup.database.update(taskReviewCycles).set({ state: "accepted" }).where(eq(taskReviewCycles.id, cycle.id));
      expect(await dao.isStillRelevant(approval)).toBe(false);
      expect(await dao.isStillRelevant({ kind: "EV-11", taskId: setup.taskId, refs: {} } as never)).toBe(true);
    } finally { await closeTaskFixture(); }
  });

  it("cancels a planning failure when the task is replanned", async () => {
    const setup = await publishedTask(); try {
      await seedPlanOperation(setup, "failed");
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const failure = { kind: "EV-12", taskId: setup.taskId, refs: { operationId: "00000000-0000-4000-8000-0000000000a1" } } as never;
      expect(await dao.isStillRelevant(failure)).toBe(true);
      await setup.database.update(tasks).set({ planningOperationId: null }).where(eq(tasks.id, setup.taskId));
      expect(await dao.isStillRelevant(failure)).toBe(false);
    } finally { await closeTaskFixture(); }
  });

  it("cancels a launch failure after a newer work session opens", async () => {
    const setup = await publishedTask(); try {
      await seedReview(setup);
      const [decision] = await setup.database.select().from(taskPlanningDecisions);
      const failedId = crypto.randomUUID();
      const openedAt = new Date("2026-11-30T12:00:00Z");
      const values = { taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision.id, route: "tech_spec", checkoutPath: "/tmp/task", dirty: false };
      await setup.database.insert(taskTerminalSessions).values({ ...values, id: failedId, requestKey: crypto.randomUUID(), status: "launch_failed", openedAt });
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const failure = { kind: "EV-13", taskId: setup.taskId, refs: { sessionId: failedId } } as never;
      expect(await dao.isStillRelevant(failure)).toBe(true);
      await setup.database.insert(taskTerminalSessions).values({ ...values, id: crypto.randomUUID(), requestKey: crypto.randomUUID(), status: "asking", openedAt: new Date(openedAt.getTime() + 1_000) });
      expect(await dao.isStillRelevant(failure)).toBe(false);
    } finally { await closeTaskFixture(); }
  });

  it("cancels a paused plan after it resumes", async () => {
    const setup = await publishedTask(); try {
      const planId = crypto.randomUUID();
      const runId = crypto.randomUUID();
      await setup.database.insert(taskSessionPlans).values({ id: planId, taskId: setup.taskId, tasksFolder: "docs/tasks", manifestVersion: 1, updatedBy: setup.ownerId });
      await setup.database.insert(taskSessionPlanRuns).values({ id: runId, planId, hostId: "host", startedBy: setup.ownerId, state: "paused", requestKey: crypto.randomUUID() });
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const failure = { kind: "EV-14", taskId: setup.taskId, refs: { planRunId: runId } } as never;
      expect(await dao.isStillRelevant(failure)).toBe(true);
      await setup.database.update(taskSessionPlanRuns).set({ state: "running" }).where(eq(taskSessionPlanRuns.id, runId));
      expect(await dao.isStillRelevant(failure)).toBe(false);
    } finally { await closeTaskFixture(); }
  });

  it("cancels a review failure after the cycle resumes", async () => {
    const setup = await publishedTask(); try {
      const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(setup, "failed")).returning();
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const failure = { kind: "EV-15", taskId: setup.taskId, refs: { cycleId: cycle.id } } as never;
      expect(await dao.isStillRelevant(failure)).toBe(true);
      await setup.database.update(taskReviewCycles).set({ state: "reviewing" }).where(eq(taskReviewCycles.id, cycle.id));
      expect(await dao.isStillRelevant(failure)).toBe(false);
    } finally { await closeTaskFixture(); }
  });

  it("cancels a publication failure when another publication starts", async () => {
    const setup = await publishedTask(); try {
      const [blocked] = await setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "high", branch: "feature", baseBranch: "main", issueReference: "closes", state: "blocked", startedAt: new Date("2026-11-30T12:00:00Z") }).returning();
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const failure = { kind: "EV-16", taskId: setup.taskId, refs: { publicationId: blocked.id } } as never;
      expect(await dao.isStillRelevant(failure)).toBe(true);
      await setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "high", branch: "feature-2", baseBranch: "main", issueReference: "closes", state: "publishing", startedAt: new Date("2026-11-30T12:01:00Z") });
      expect(await dao.isStillRelevant(failure)).toBe(false);
    } finally { await closeTaskFixture(); }
  });

  it("removes notifications with their task", async () => {
    const setup = await taskFixture(); try {
      await setup.database.insert(tasks).values({ id: setup.taskId, projectId: setup.project.id, authorUserId: setup.ownerId, repositoryId: "202", repositoryNodeId: "R_202", status: "draft_ready", title: "Excluir" });
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: "EV-11:deleted-task:pull-request", refs: {}, content: {}, dueAt: new Date(), nextAttemptAt: new Date() });
      await setup.database.delete(tasks).where(eq(tasks.id, setup.taskId));
      expect(await setup.database.select().from(notificationDeliveries)).toEqual([]);
    } finally { await closeTaskFixture(); }
  });
});
