import { describe, expect, it } from "vitest";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { notificationDeliveries } from "../src/infra/database/schema";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const now = new Date("2026-11-30T12:00:00.000Z");
const DELIVERY_COUNT = 6;
const CLAIM_BATCH = 4;

describe("notification delivery claim", () => {
  it("never hands the same rows to two concurrent workers", async () => {
    const setup = await publishedTask();
    try {
      const rows = Array.from({ length: DELIVERY_COUNT }, (_, index) => ({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: `claim:${index}`, refs: {}, content: {}, dueAt: now, nextAttemptAt: now }));
      await setup.database.insert(notificationDeliveries).values(rows);
      const [first, second] = await Promise.all([new DrizzleNotificationDeliveryDao(setup.database).claimDue(now, CLAIM_BATCH), new DrizzleNotificationDeliveryDao(setup.database).claimDue(now, CLAIM_BATCH)]);
      const claimedIds = [...first, ...second].map((row) => row.id);
      expect(new Set(claimedIds).size).toBe(claimedIds.length);
      expect(claimedIds).toHaveLength(DELIVERY_COUNT);
    } finally { await closeTaskFixture(); }
  });
  it("keeps claimed rows unavailable after the claim transaction ends and releases them after the lease", async () => {
    const setup = await publishedTask();
    try {
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: "claim:lease", refs: {}, content: {}, dueAt: now, nextAttemptAt: now });
      const dao = new DrizzleNotificationDeliveryDao(setup.database);
      expect(await dao.claimDue(now, 20)).toHaveLength(1);
      expect(await dao.claimDue(now, 20)).toEqual([]);
      expect(await dao.claimDue(new Date(now.getTime() + 6 * 60_000), 20)).toHaveLength(1);
    } finally { await closeTaskFixture(); }
  });
});
