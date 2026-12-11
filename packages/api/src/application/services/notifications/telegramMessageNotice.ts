import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";
import type { NotificationDetail } from "./workNotificationRecorder";
import { escapeAgentHtml } from "./agentTextEscape";
import { splitAgentText, toPlainText, toTelegramHtml, telegramVisibleLength } from "./agentText";
import { TELEGRAM_CONTINUATION, TELEGRAM_TEXT_LIMIT, type TelegramText } from "./telegramText";

type NoticeInput = { code: NotificationEventCode; content: { projectName: string; issueNumber: number; issueTitle: string; pullRequestUrl?: string; detail?: NotificationDetail }; workUrl: string };

export function buildTelegramNotice({ code, content, workUrl }: NoticeInput) {
  const { subject, action } = NOTIFICATION_CATALOG[code];
  const report = noticeReport(content.detail);
  const pr = code === "EV-11" && content.pullRequestUrl ? `Pull request: ${content.pullRequestUrl}` : "";
  const full = composeNotice({ title: `Flow Dev · #${content.issueNumber} ${content.issueTitle}`, project: content.projectName, subject, action, report, pr, workUrl });
  if (telegramVisibleLength(full.html) <= TELEGRAM_TEXT_LIMIT) return { text: full };
  const truncatedReport = truncateReport({ body: report.body, compose: (body) => composeNotice({ title: `Flow Dev · #${content.issueNumber} ${content.issueTitle}`, project: content.projectName, subject, action, report: { ...report, body }, pr, workUrl }) });
  return { text: truncatedReport };
}

function noticeReport(detail?: NotificationDetail) {
  if (!detail) return { body: "", verdict: null };
  if (detail.kind === "text") return splitAgentText(detail.text);
  if (detail.kind === "permission") return { body: `${detail.title}\nDecida no Flow Dev`, verdict: null };
  return { body: "", verdict: null };
}

type NoticeReport = ReturnType<typeof noticeReport>;
type ComposeInput = { title: string; project: string; subject: string; action: string; report: NoticeReport; pr: string; workUrl: string };

function composeNotice(input: ComposeInput): TelegramText {
  const verdictHtml = input.report.verdict ? `Veredito: <b>${escapeAgentHtml(input.report.verdict)}</b>` : "";
  const verdictPlain = input.report.verdict ? `Veredito: ${input.report.verdict}` : "";
  const reportHtml = input.report.body ? toTelegramHtml(input.report.body) : "";
  const reportPlain = input.report.body ? toPlainText(input.report.body) : "";
  const html = [`<b>${escapeAgentHtml(input.title)}</b>`, escapeAgentHtml(input.project), `<b>${escapeAgentHtml(input.subject)}</b>`, escapeAgentHtml(input.action), verdictHtml, reportHtml, escapeAgentHtml(input.pr), `Abrir o trabalho: ${escapeAgentHtml(input.workUrl)}`].filter(Boolean).join("\n");
  const plain = [input.title, input.project, input.subject, input.action, verdictPlain, reportPlain, input.pr, `Abrir o trabalho: ${input.workUrl}`].filter(Boolean).join("\n");
  return { html, plain };
}

function truncateReport({ body, compose }: { body: string; compose: (body: string) => TelegramText }): TelegramText {
  const blocks = body.split(/\n\s*\n/).filter(Boolean);
  let accepted = "";
  for (const block of blocks) {
    const candidate = `${accepted ? `${accepted}\n\n` : ""}${block}\n\n${TELEGRAM_CONTINUATION}`;
    if (telegramVisibleLength(compose(candidate).html) > TELEGRAM_TEXT_LIMIT) break;
    accepted = accepted ? `${accepted}\n\n${block}` : block;
  }
  const result = compose(`${accepted ? `${accepted}\n\n` : ""}${TELEGRAM_CONTINUATION}`);
  return telegramVisibleLength(result.html) <= TELEGRAM_TEXT_LIMIT ? result : compose(TELEGRAM_CONTINUATION);
}
