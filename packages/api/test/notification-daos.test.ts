import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { notificationDeliveries } from "../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

describe("notification delivery DAO", () => {
  it("inserts an occurrence once and claims only due pending rows", async () => {
    const setup = await publishedTask();
    try {
      const dao = new DrizzleNotificationDeliveryDao(setup.database);
      const now = new Date("2026-11-30T12:00:00.000Z");
      const row = { userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-02", occurrenceKey: "EV-02:task:session:request", refs: {}, content: {}, dueAt: now, nextAttemptAt: now };
      await dao.insertIgnoringDuplicate(row);
      await dao.insertIgnoringDuplicate(row);
      await dao.insertIgnoringDuplicate({ ...row, occurrenceKey: "later", nextAttemptAt: new Date(now.getTime() + 1000) });
      const inserted = await setup.database.select().from(notificationDeliveries);
      expect(inserted).toHaveLength(2);
      const claims = await setup.database.transaction(async (tx) => {
        const held = await tx.select().from(notificationDeliveries).where(eq(notificationDeliveries.occurrenceKey, row.occurrenceKey)).for("update");
        const concurrent = await dao.claimDue(now, 20);
        return { held, concurrent };
      });
      expect(claims.held.map((item) => item.occurrenceKey)).toEqual(["EV-02:task:session:request"]);
      expect(claims.concurrent).toEqual([]);
    } finally {
      await closeTaskFixture();
    }
  });
});
