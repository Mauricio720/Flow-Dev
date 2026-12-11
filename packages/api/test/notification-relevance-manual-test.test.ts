import { describe, expect, it } from "vitest";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const delivery = (taskId: string, guideId: string) => ({ id: crypto.randomUUID(), userId: crypto.randomUUID(), taskId, projectId: null, channel: "telegram" as const, kind: "EV-22", occurrenceKey: guideId, refs: { guideId }, content: {}, state: "pending", dueAt: new Date(), attempts: 0, nextAttemptAt: new Date(), sentAt: null, providerId: null, discardReason: null, lastError: null, createdAt: new Date() });

describe("manual test guide notification relevance", () => {
  it("keeps EV-22 while its guide is ready and the newest, and drops it after a new guide starts", async () => {
    const setup = await publishedTask();
    try {
      const guides = new DrizzleManualTestGuideDao(setup.database);
      const values = { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-1", trigger: "direct_finished" as const, sourceSessionId: null, sourceCycleId: null, actorId: setup.ownerId, agent: "claude", model: "sonnet", effort: "high" };
      const guide = (await guides.insert({ ...values, state: "generating" }))!;
      const dao = createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database));
      expect(await dao.isStillRelevant(delivery(setup.taskId, guide.id))).toBe(false);
      await guides.finishReady({ id: guide.id, content: "# Teste", prepare: null, revision: guide.revision });
      expect(await dao.isStillRelevant(delivery(setup.taskId, guide.id))).toBe(true);
      await guides.insert({ ...values, trigger: "review_fixed", state: "generating" });
      expect(await dao.isStillRelevant(delivery(setup.taskId, guide.id))).toBe(false);
    } finally { await closeTaskFixture(); }
  });
});
