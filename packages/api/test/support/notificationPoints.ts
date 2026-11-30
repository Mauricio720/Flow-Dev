import { createWorkNotificationRecorder } from "../../src/application/services/notifications/workNotificationRecorder";
import { DrizzleIssueClaimDao } from "../../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationContentDao } from "../../src/infra/database/dao/notifications/drizzleNotificationContentDao";
import { DrizzleNotificationDeliveryDao } from "../../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import type { Database } from "../../src/infra/database/client";
import { notificationDeliveries } from "../../src/infra/database/schema";

export const RECORDED_AT = new Date("2026-11-30T12:00:00Z");

export function realRecorder(database: Database) {
  return createWorkNotificationRecorder({ deliveries: new DrizzleNotificationDeliveryDao(database), claims: new DrizzleIssueClaimDao(database), contents: new DrizzleNotificationContentDao(database), clock: () => RECORDED_AT, log: () => {} });
}

export async function recordedDeliveries(database: Database) {
  const rows = await database.select().from(notificationDeliveries);
  return rows.map((row) => ({ kind: row.kind, occurrenceKey: row.occurrenceKey, refs: row.refs, content: row.content, userId: row.userId, taskId: row.taskId }));
}
