import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";
import type { NotificationContentDao } from "../../database/dao/notificationContentDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";
import type { Question } from "../../terminal/sessionInteraction";
import type { NotificationInboxDao } from "../../database/dao/notificationInboxDao";
import type { NotificationChannelPreferences } from "./notificationChannelPreferences";
import { buildChannelRecords } from "./notificationFanOut";
import type { AutomationDao } from "../../database/dao/automationDao";
import { automationHolds } from "./automationNotificationHold";

export type NotificationDetail = { kind: "text"; text: string } | { kind: "question"; requestId: string; questions: Question[] } | { kind: "permission"; requestId: string; title: string };
export type WorkNotificationEvent = { code: NotificationEventCode; projectId: string; taskId: string; occurrence: string; refs: Record<string, string | number>; content?: { pullRequestUrl?: string }; detail?: NotificationDetail };
export interface WorkNotificationRecorder { record(event: WorkNotificationEvent): Promise<void> }
type RecorderDependencies = { deliveries: NotificationDeliveryDao; inbox: NotificationInboxDao; channels: Pick<NotificationChannelPreferences, "readChannels">; claims: Pick<IssueClaimDao, "claimByTask">; automations?: Pick<AutomationDao, "findActive">; contents?: NotificationContentDao; clock: () => Date; log: (event: Record<string, unknown>) => void };
export function createWorkNotificationRecorder({ deliveries, inbox, channels, claims, automations, contents, clock, log }: RecorderDependencies): WorkNotificationRecorder {
  return { record: async (event) => {
    try {
      const claim = await claims.claimByTask(event.projectId, event.taskId);
      if (!claim?.operatorUserId) return;
      const running = await runningAutomation(automations, event);
      if (automationHolds(event.code, running)) return;
      const work = contents ? await contents.workContent(event.projectId, event.taskId) : {};
      if (!work) return;
      const preferences = await channels.readChannels(claim.operatorUserId);
      const records = buildChannelRecords({ event, userId: claim.operatorUserId, preferences, now: clock(), work });
      await writeRecords({ records, inbox, deliveries, log, event });
    } catch {
      log({ event: "notification_record_failed", kind: event.code, taskId: event.taskId });
    }
  } };
}

async function runningAutomation(automations: RecorderDependencies["automations"], event: WorkNotificationEvent) {
  if (!automations) return false;
  try { return (await automations.findActive(event.taskId))?.state === "running"; }
  catch { return false; }
}

async function writeRecords({ records, inbox, deliveries, log, event }: { records: ReturnType<typeof buildChannelRecords>; inbox: NotificationInboxDao; deliveries: NotificationDeliveryDao; log: RecorderDependencies["log"]; event: WorkNotificationEvent }) {
  const writes = [];
  if (records.inboxItem) writes.push(inbox.insertIfAbsent(records.inboxItem));
  writes.push(...records.deliveries.map((delivery) => deliveries.insertIgnoringDuplicate(delivery)));
  const results = await Promise.allSettled(writes);
  if (results.some((result) => result.status === "rejected")) log({ event: "notification_record_failed", kind: event.code, taskId: event.taskId });
}

export const NOOP_WORK_NOTIFICATION_RECORDER: WorkNotificationRecorder = { record: async () => {} };
export const notificationGroupForEvent = (code: NotificationEventCode) => NOTIFICATION_CATALOG[code].group;
