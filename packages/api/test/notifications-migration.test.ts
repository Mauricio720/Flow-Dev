import { describe, expect, it } from "vitest";
import { applyMigration, testDatabase } from "./database";
import { eq } from "drizzle-orm";
import { notificationDeliveries, tasks, userNotificationSettings, users } from "../src/infra/database/schema";
import { taskFixture, closeTaskFixture } from "./task-api-support";

describe("0064 notifications migration", () => {
  it("creates and rolls back notification tables", async () => {
    const database = await testDatabase();
    try {
      await applyMigration(database.client, "0064_notifications_rollback");
      const [rolledBack] = await database.client`select to_regclass('user_notification_settings') as settings, to_regclass('notification_deliveries') as deliveries`;
      expect(rolledBack).toEqual({ settings: null, deliveries: null });
      await applyMigration(database.client, "0064_notifications");
      const [reapplied] = await database.client`select to_regclass('user_notification_settings') as settings, to_regclass('notification_deliveries') as deliveries`;
      expect(reapplied).toEqual({ settings: "user_notification_settings", deliveries: "notification_deliveries" });
    } finally {
      await database.close();
    }
  });

  it("enforces pending token fields and cascades task and user deletes", async () => {
    const setup = await taskFixture();
    try {
      await setup.database.insert(tasks).values({ id: setup.taskId, projectId: setup.project.id, authorUserId: setup.ownerId, repositoryId: "202", repositoryNodeId: "R_202" });
      await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, unsubscribeTokenHash: "hash" });
      await expect(setup.client`insert into user_notification_settings (user_id, unsubscribe_token_hash, pending_email) values (${setup.ownerId}, 'partial-hash', 'ana@empresa.com')`).rejects.toThrow();
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-08", occurrenceKey: "EV-08:task:run", dueAt: new Date(), nextAttemptAt: new Date() });
      await setup.database.delete(tasks).where(eq(tasks.id, setup.taskId));
      expect(await setup.database.select().from(notificationDeliveries)).toHaveLength(0);
      await setup.database.delete(users).where(eq(users.id, setup.ownerId));
      expect(await setup.database.select().from(userNotificationSettings)).toHaveLength(0);
    } finally {
      await closeTaskFixture();
    }
  });
});
