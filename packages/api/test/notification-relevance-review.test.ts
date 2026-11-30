import { describe, expect, it } from "vitest";
import { taskReviewCycles, taskSessionPlanRuns, taskSessionPlans } from "../src/infra/database/schema";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const eventAt = new Date("2026-11-30T12:00:00Z");
const cycleAt = (setup: Awaited<ReturnType<typeof publishedTask>>, state: string, startedAt: Date) => ({ taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "codex", executorModel: "codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, state, startedAt });

describe("notification relevance after review starts", () => {
  it("keeps the plan completion notice when only an earlier stopped review exists", async () => {
    const setup = await publishedTask();
    try {
      const planId = crypto.randomUUID();
      const runId = crypto.randomUUID();
      await setup.database.insert(taskSessionPlans).values({ id: planId, taskId: setup.taskId, tasksFolder: "docs/tasks", manifestVersion: 1, updatedBy: setup.ownerId });
      await setup.database.insert(taskSessionPlanRuns).values({ id: runId, planId, hostId: "host", startedBy: setup.ownerId, state: "completed", requestKey: crypto.randomUUID() });
      await setup.database.insert(taskReviewCycles).values(cycleAt(setup, "stopped", new Date(eventAt.getTime() - 3_600_000)));
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const delivery = { kind: "EV-08", taskId: setup.taskId, createdAt: eventAt, refs: { planRunId: runId } } as never;
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      await setup.database.insert(taskReviewCycles).values(cycleAt(setup, "reviewing", new Date(eventAt.getTime() + 1_000)));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("keeps the direct execution notice when only an earlier stopped review exists", async () => {
    const setup = await publishedTask();
    try {
      await setup.database.insert(taskReviewCycles).values(cycleAt(setup, "stopped", new Date(eventAt.getTime() - 3_600_000)));
      const dao = new DrizzleNotificationRelevanceDao(setup.database);
      const sessionId = crypto.randomUUID();
      const delivery = { kind: "EV-09", taskId: setup.taskId, createdAt: eventAt, refs: { sessionId } } as never;
      expect(await dao.isStillRelevant(delivery)).toBe(true);
      await setup.database.insert(taskReviewCycles).values(cycleAt(setup, "reviewing", new Date(eventAt.getTime() + 1_000)));
      expect(await dao.isStillRelevant(delivery)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
});
