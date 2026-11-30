import { createWorkNotificationRecorder, type WorkNotificationRecorder } from "../application/services/notifications/workNotificationRecorder";
import { DrizzleIssueClaimDao } from "./database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationContentDao } from "./database/dao/notifications/drizzleNotificationContentDao";
import { DrizzleNotificationDeliveryDao } from "./database/dao/notifications/drizzleNotificationDeliveryDao";
import type { Database } from "./database/client";

export function createWorkNotificationRecorderFor(database: Database): WorkNotificationRecorder {
  return createWorkNotificationRecorder({
    deliveries: new DrizzleNotificationDeliveryDao(database),
    claims: new DrizzleIssueClaimDao(database),
    contents: new DrizzleNotificationContentDao(database),
    clock: () => new Date(),
    log: (event) => process.stderr.write(`${JSON.stringify(event)}\n`),
  });
}
