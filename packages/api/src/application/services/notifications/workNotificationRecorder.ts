import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";
import type { NotificationContentDao } from "../../database/dao/notificationContentDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";

export type WorkNotificationEvent = { code: NotificationEventCode; projectId: string; taskId: string; occurrence: string; refs: Record<string, string | number>; content?: { pullRequestUrl?: string } };
export interface WorkNotificationRecorder { record(event: WorkNotificationEvent): Promise<void> }
type RecorderDependencies = { deliveries: NotificationDeliveryDao; claims: Pick<IssueClaimDao, "claimByTask">; contents?: NotificationContentDao; clock: () => Date; log: (event: Record<string, unknown>) => void };
const DISPATCH_DELAY_MS = 120_000;

export function createWorkNotificationRecorder({ deliveries, claims, contents, clock, log }: RecorderDependencies): WorkNotificationRecorder {
  return { record: async (event) => {
    try {
      const claim = await claims.claimByTask(event.projectId, event.taskId);
      if (!claim?.operatorUserId) return;
      const work = contents ? await contents.workContent(event.projectId, event.taskId) : {};
      if (!work) return;
      const dueAt = new Date(clock().getTime() + DISPATCH_DELAY_MS);
      await deliveries.insertIgnoringDuplicate({ userId: claim.operatorUserId, taskId: event.taskId, projectId: event.projectId, kind: event.code, occurrenceKey: `${event.code}:${event.taskId}:${event.occurrence}`, refs: event.refs, content: { ...work, ...event.content }, dueAt, nextAttemptAt: dueAt });
    } catch {
      log({ event: "notification_record_failed", kind: event.code, taskId: event.taskId });
    }
  } };
}

export const NOOP_WORK_NOTIFICATION_RECORDER: WorkNotificationRecorder = { record: async () => {} };
export const notificationGroupForEvent = (code: NotificationEventCode) => NOTIFICATION_CATALOG[code].group;
