import { createWorkNotificationRecorder, type WorkNotificationRecorder } from "../application/services/notifications/workNotificationRecorder";
import { DrizzleIssueClaimDao } from "./database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationContentDao } from "./database/dao/notifications/drizzleNotificationContentDao";
import { DrizzleNotificationDeliveryDao } from "./database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationInboxDao } from "./database/dao/notifications/drizzleNotificationInboxDao";
import { DrizzleNotificationChannelsDao } from "./database/dao/notifications/drizzleNotificationChannelsDao";
import { createNotificationChannelPreferences } from "../application/services/notifications/notificationChannelPreferences";
import { DrizzleAutomationDao } from "./database/dao/automation/drizzleAutomationDao";
import type { Database } from "./database/client";

export function createWorkNotificationRecorderFor(database: Database): WorkNotificationRecorder {
  return createWorkNotificationRecorder({
    deliveries: new DrizzleNotificationDeliveryDao(database),
    inbox: new DrizzleNotificationInboxDao(database),
    channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(database) }),
    claims: new DrizzleIssueClaimDao(database),
    automations: new DrizzleAutomationDao(database),
    contents: new DrizzleNotificationContentDao(database),
    clock: () => new Date(),
    log: (event) => process.stderr.write(`${JSON.stringify(event)}\n`),
  });
}
