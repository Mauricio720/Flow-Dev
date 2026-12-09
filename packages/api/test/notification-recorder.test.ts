import { describe, expect, it } from "vitest";
import { notificationDeliveries, notificationInbox } from "../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationInboxDao } from "../src/infra/database/dao/notifications/drizzleNotificationInboxDao";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { createWorkNotificationRecorder } from "../src/application/services/notifications/workNotificationRecorder";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

describe("notification recorder", () => {
  it("deduplicates the same occurrence while preserving distinct requests", async () => {
    const setup = await publishedTask();
    try {
      const recorder = createWorkNotificationRecorder({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), inbox: new DrizzleNotificationInboxDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }), claims: new DrizzleIssueClaimDao(setup.database), clock: () => new Date("2026-11-30T12:00:00Z"), log: () => {} });
      const event = { code: "EV-02" as const, projectId: setup.project.id, taskId: setup.taskId, occurrence: "session-1:request-1", refs: { sessionId: "session-1", requestId: "request-1" } };
      await recorder.record(event);
      await recorder.record(event);
      await recorder.record({ ...event, occurrence: "session-1:request-2", refs: { sessionId: "session-1", requestId: "request-2" } });
      const rows = await setup.database.select().from(notificationDeliveries);
      expect(rows).toHaveLength(4);
      expect(rows.map((row) => `${row.channel}:${row.occurrenceKey}`).sort()).toEqual(["email:EV-02:" + setup.taskId + ":session-1:request-1", "telegram:EV-02:" + setup.taskId + ":session-1:request-1", "email:EV-02:" + setup.taskId + ":session-1:request-2", "telegram:EV-02:" + setup.taskId + ":session-1:request-2"].sort());
      expect(rows.every((row) => row.dueAt.toISOString() === "2026-11-30T12:02:00.000Z" && row.userId === setup.ownerId && row.attempts === 0 && row.state === "pending")).toBe(true);
      expect(await setup.database.select().from(notificationInbox)).toHaveLength(2);
    } finally {
      await closeTaskFixture();
    }
  });
});
