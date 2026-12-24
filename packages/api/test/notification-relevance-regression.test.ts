import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskPublications, taskReviewCycles } from "../src/infra/database/schema";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const delivery = (kind: string, taskId: string, cycleId: string, round = 1) => ({ id: crypto.randomUUID(), userId: crypto.randomUUID(), taskId, projectId: null, channel: "email" as const, kind, occurrenceKey: `${kind}:${cycleId}:${round}`, refs: { cycleId, round }, content: {}, state: "pending" as const, dueAt: new Date(), attempts: 0, nextAttemptAt: new Date(), sentAt: null, providerId: null, discardReason: null, lastError: null, createdAt: new Date() });
const cycleValues = (setup: Awaited<ReturnType<typeof publishedTask>>, state: string) => ({ taskId: setup.taskId, projectId: setup.project.id, hostId: "regression-host", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "sonnet", reviewerEffort: "high", executorAgent: "codex", executorModel: "codex", executorEffort: "high", tasksFolder: "docs/specs/test", partial: false, kind: "regression", state });

afterEach(async () => { await closeTaskFixture(); });

describe("regression notification relevance", () => {
  it("V-10d clears EV-26 after decision, EV-27 after retry and EV-25 after publication starts", async () => {
    const setup = await publishedTask();
    try {
      await seedReview(setup);
      const [cycle] = await setup.database.insert(taskReviewCycles).values(cycleValues(setup, "caveats")).returning();
      const dao = createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database));
      const waiting = delivery("EV-26", setup.taskId, cycle!.id);
      const failure = delivery("EV-27", setup.taskId, cycle!.id);
      const completed = delivery("EV-25", setup.taskId, cycle!.id);
      expect(await dao.isStillRelevant(waiting)).toBe(true);
      await setup.database.update(taskReviewCycles).set({ state: "accepted" }).where(eq(taskReviewCycles.id, cycle!.id));
      expect(await dao.isStillRelevant(waiting)).toBe(false);
      await setup.database.update(taskReviewCycles).set({ state: "failed" }).where(eq(taskReviewCycles.id, cycle!.id));
      expect(await dao.isStillRelevant(failure)).toBe(true);
      await setup.database.update(taskReviewCycles).set({ state: "reviewing" }).where(eq(taskReviewCycles.id, cycle!.id));
      expect(await dao.isStillRelevant(failure)).toBe(false);
      await setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, cycle!.id));
      expect(await dao.isStillRelevant(completed)).toBe(true);
      await setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "publish", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "sonnet", effort: "high", branch: "feature", baseBranch: "main", issueReference: "closes", state: "publishing" });
      expect(await dao.isStillRelevant(completed)).toBe(false);
    } finally { await closeTaskFixture(); }
  });
});
