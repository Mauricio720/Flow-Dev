import { describe, expect, it } from "vitest";
import { applyMigration } from "./database";
import { taskFixture, closeTaskFixture } from "./task-api-support";
import { userNotificationSettings } from "../src/infra/database/schema";

describe("0065 notification channels migration", () => {
  it("backfills email preferences, separates delivery uniqueness by channel, and rolls back", async () => {
    const setup = await taskFixture();
    const failureAt = new Date("2026-12-08T10:00:00.000Z");
    try {
      await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, unsubscribeTokenHash: "unsubscribe-hash", failuresEnabled: false, lastFailureAt: failureAt });
      await applyMigration(setup.client, "0065_notification_channels_rollback");
      await setup.client`insert into notification_deliveries (user_id, kind, occurrence_key, refs, content, due_at, next_attempt_at) values (${setup.ownerId}, 'EV-02', 'EV-02:task:occurrence', '{}', '{}', ${failureAt.toISOString()}, ${failureAt.toISOString()})`;
      await applyMigration(setup.client, "0065_notification_channels");
      const [preferences] = await setup.client`select channel, enabled, notify_waiting, notify_completed, notify_failures, extract(epoch from last_failure_at)::bigint as last_failure_epoch from user_notification_channels where user_id = ${setup.ownerId}`;
      expect({ ...preferences, last_failure_epoch: Number(preferences.last_failure_epoch) }).toEqual({ channel: "email", enabled: true, notify_waiting: true, notify_completed: true, notify_failures: false, last_failure_epoch: Math.floor(failureAt.getTime() / 1000) });
      const [delivery] = await setup.client`select channel from notification_deliveries where occurrence_key = 'EV-02:task:occurrence'`;
      expect(delivery).toEqual({ channel: "email" });
      await setup.client`insert into notification_deliveries (user_id, kind, occurrence_key, channel, due_at, next_attempt_at) values (${setup.ownerId}, 'EV-02', 'EV-02:task:occurrence', 'telegram', ${failureAt.toISOString()}, ${failureAt.toISOString()})`;
      await expect(setup.client`insert into notification_deliveries (user_id, kind, occurrence_key, channel, due_at, next_attempt_at) values (${setup.ownerId}, 'EV-02', 'EV-02:task:occurrence', 'telegram', ${failureAt.toISOString()}, ${failureAt.toISOString()})`).rejects.toThrow();
      await applyMigration(setup.client, "0065_notification_channels_rollback");
      const [rolledBack] = await setup.client`select to_regclass('user_notification_channels') as channels, to_regclass('notification_inbox') as inbox, to_regclass('telegram_poll_state') as poll_state, exists (select 1 from information_schema.columns where table_name = 'notification_deliveries' and column_name = 'channel') as has_channel, (select count(*)::int from notification_deliveries) as deliveries`;
      expect(rolledBack).toEqual({ channels: null, inbox: null, poll_state: null, has_channel: false, deliveries: 1 });
      await expect(setup.client`insert into notification_deliveries (user_id, kind, occurrence_key, due_at, next_attempt_at) values (${setup.ownerId}, 'EV-02', 'EV-02:task:occurrence', ${failureAt.toISOString()}, ${failureAt.toISOString()})`).rejects.toThrow();
    } finally {
      await closeTaskFixture();
    }
  });
});
