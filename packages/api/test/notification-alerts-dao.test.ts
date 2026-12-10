import { describe, expect, it } from "vitest";
import { DrizzleNotificationAlertsDao } from "../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { userNotificationAlerts } from "../src/infra/database/schema";
import { applyMigration } from "./database";
import { closeTaskFixture, taskFixture } from "./task-api-support";

const UPDATED_AT = new Date("2026-12-10T10:00:00.000Z");

describe("notification alert preferences DAO", () => {
  it("V-05a uses defaults without a row and upserts only supplied preferences", async () => {
    const setup = await taskFixture();
    try {
      const dao = new DrizzleNotificationAlertsDao(setup.database);
      expect(await dao.read(setup.ownerId)).toEqual({ sound: true, highlight: true });
      expect(await dao.update(setup.ownerId, { sound: false }, UPDATED_AT)).toEqual({ sound: false, highlight: true });
      expect(await dao.read(setup.ownerId)).toEqual({ sound: false, highlight: true });
      expect(await setup.database.select().from(userNotificationAlerts)).toHaveLength(1);
    } finally { await closeTaskFixture(); }
  });

  it("V-05g rolls the table back and cascades preferences when the user is deleted", async () => {
    const setup = await taskFixture();
    try {
      await setup.database.insert(userNotificationAlerts).values({ userId: setup.ownerId, soundEnabled: false });
      await applyMigration(setup.client, "0068_notification_alerts_rollback");
      const [rolledBack] = await setup.client`select to_regclass('user_notification_alerts') as table_name`;
      expect(rolledBack!.table_name).toBeNull();
      await applyMigration(setup.client, "0068_notification_alerts");
      await setup.client`insert into user_notification_alerts (user_id, sound_enabled) values (${setup.ownerId}, false)`;
      await setup.client`delete from users where id = ${setup.ownerId}`;
      const [remaining] = await setup.client`select count(*)::int as count from user_notification_alerts`;
      expect(remaining!.count).toBe(0);
    } finally { await closeTaskFixture(); }
  });
});
