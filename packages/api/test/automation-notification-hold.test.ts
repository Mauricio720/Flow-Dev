import { describe, expect, it } from "vitest";
import { automationHolds } from "../src/application/services/notifications/automationNotificationHold";
import { seedAutomation } from "./automation-support";
import { recordedDeliveries } from "./support/notificationPoints";
import { createWorkNotificationRecorder } from "../src/application/services/notifications/workNotificationRecorder";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationInboxDao } from "../src/infra/database/dao/notifications/drizzleNotificationInboxDao";
import { DrizzleAutomationDao } from "../src/infra/database/dao/automation/drizzleAutomationDao";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

describe("automation notification hold", () => {
  it("retains every work notice except questions, publication and automation pauses", async () => {
    const setup = await publishedTask();
    try {
      await seedAutomation(setup);
      const recorder = createWorkNotificationRecorder({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), inbox: new DrizzleNotificationInboxDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }), claims: new DrizzleIssueClaimDao(setup.database), automations: new DrizzleAutomationDao(setup.database), clock: () => new Date("2026-11-30T12:00:00Z"), log: () => {} });
      await recorder.record({ code: "EV-10", projectId: setup.project.id, taskId: setup.taskId, occurrence: "review", refs: {} });
      await recorder.record({ code: "EV-02", projectId: setup.project.id, taskId: setup.taskId, occurrence: "question", refs: { sessionId: "session" } });
      await recorder.record({ code: "EV-29", projectId: setup.project.id, taskId: setup.taskId, occurrence: "automation:1", refs: { automationId: "automation" }, detail: { kind: "text", text: "A revisão terminou com ressalvas" } });
      expect((await recordedDeliveries(setup.database)).map((row) => row.kind).sort()).toEqual(["EV-02", "EV-29"]);
    } finally { await closeTaskFixture(); }
  });
  it("holds only intermediate codes for a running automation", () => {
    expect(["EV-02", "EV-11", "EV-29"].map((code) => automationHolds(code as never, true))).toEqual([false, false, false]);
    expect(automationHolds("EV-22", true)).toBe(true);
    expect(automationHolds("EV-22", false)).toBe(false);
  });
});
