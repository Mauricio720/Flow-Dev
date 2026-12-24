import type { NotificationInboxRecord } from "../../database/dao/notificationInboxDao";
import { isBellOnly, NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";

type InboxContent = { projectName?: string; issueNumber?: number; issueTitle?: string; detail?: string };

export function toInboxItem(record: NotificationInboxRecord) {
  const content = record.content as InboxContent;
  const code = record.kind as NotificationEventCode;
  return {
    id: record.id,
    code,
    subject: isBellOnly(code) && content.detail ? content.detail : NOTIFICATION_CATALOG[code].subject,
    projectName: content.projectName ?? "",
    issueNumber: content.issueNumber ?? 0,
    issueTitle: content.issueTitle ?? "",
    workPath: `/projects/${record.projectId}/work/${record.taskId}`,
    createdAt: record.createdAt,
    readAt: record.readAt,
    resolvedAt: record.resolvedAt,
  };
}

export function toLatestInboxItem(record: NotificationInboxRecord) {
  const item = toInboxItem(record);
  return { id: item.id, createdAt: item.createdAt, issueNumber: item.issueNumber, issueTitle: item.issueTitle, subject: item.subject, workPath: item.workPath };
}
