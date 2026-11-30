import { describe, expect, it } from "vitest";
import { notificationDeliveries } from "../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { createWorkNotificationRecorder } from "../src/application/services/notifications/workNotificationRecorder";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

describe("notification recorder", () => {
  it("deduplicates the same occurrence while preserving distinct requests", async () => {
    const setup = await publishedTask();
    try {
      const recorder = createWorkNotificationRecorder({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), claims: new DrizzleIssueClaimDao(setup.database), clock: () => new Date("2026-11-30T12:00:00Z"), log: () => {} });
      const event = { code: "EV-02" as const, projectId: setup.project.id, taskId: setup.taskId, occurrence: "session-1:request-1", refs: { sessionId: "session-1", requestId: "request-1" } };
      await recorder.record(event);
      await recorder.record(event);
      await recorder.record({ ...event, occurrence: "session-1:request-2", refs: { sessionId: "session-1", requestId: "request-2" } });
      const rows = await setup.database.select().from(notificationDeliveries);
      expect(rows).toHaveLength(2);
      expect(rows.map((row) => row.occurrenceKey).sort()).toEqual(["EV-02:" + setup.taskId + ":session-1:request-1", "EV-02:" + setup.taskId + ":session-1:request-2"].sort());
      expect(rows.every((row) => row.dueAt.toISOString() === "2026-11-30T12:02:00.000Z" && row.userId === setup.ownerId && row.attempts === 0 && row.state === "pending")).toBe(true);
    } finally {
      await closeTaskFixture();
    }
  });
});
