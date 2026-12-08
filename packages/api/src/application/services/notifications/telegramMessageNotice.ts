import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";
import type { NotificationDetail } from "./workNotificationRecorder";

type NoticeInput = { code: NotificationEventCode; content: { projectName: string; issueNumber: number; issueTitle: string; pullRequestUrl?: string; detail?: NotificationDetail }; workUrl: string };

export function buildTelegramNotice({ code, content, workUrl }: NoticeInput) {
  const { subject, action } = NOTIFICATION_CATALOG[code];
  const detail = noticeDetail(content.detail);
  const pr = code === "EV-11" && content.pullRequestUrl ? `Pull request: ${content.pullRequestUrl}` : "";
  const lines = [`Flow Dev · #${content.issueNumber} ${content.issueTitle}`, content.projectName, subject, action, detail, pr, `Abrir o trabalho: ${workUrl}`].filter(Boolean);
  return { text: lines.join("\n") };
}

function noticeDetail(detail?: NotificationDetail) {
  if (!detail) return "";
  if (detail.kind === "text") return detail.text;
  if (detail.kind === "permission") return `${detail.title}\nDecida no Flow Dev`;
  return "";
}
