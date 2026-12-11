import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";
import { escapeEmailHtml } from "./notificationEmailLayout";
import { splitAgentText, toEmailHtml, toPlainText } from "./agentText";

type EventEmailInput = { code: NotificationEventCode; content: { projectName: string; issueNumber: number; issueTitle: string; pullRequestUrl?: string; detail?: { kind: "text"; text: string } }; links: { work: string; settings: string; unsubscribe: string } };
export function buildEventEmail({ code, content, links }: EventEmailInput) {
  const { subject: eventSubject, action } = NOTIFICATION_CATALOG[code];
  const subject = `Flow Dev · #${content.issueNumber} ${content.issueTitle}: ${eventSubject}`;
  const workLink = escapeEmailHtml(links.work);
  const detail = content.detail?.kind === "text" ? splitAgentText(content.detail.text) : null;
  const detailText = detail?.body ? `\n\n${toPlainText(detail.body)}` : "";
  const verdictText = detail?.verdict ? `\nVeredito: ${detail.verdict}` : "";
  const detailHtml = detail?.body ? toEmailHtml(detail.body) : "";
  const verdictHtml = detail?.verdict ? `<p><strong>Veredito: ${escapeEmailHtml(detail.verdict)}</strong></p>` : "";
  const prText = code === "EV-11" && content.pullRequestUrl ? `\nPull request: ${content.pullRequestUrl}` : "";
  const text = `${content.projectName} · #${content.issueNumber} ${content.issueTitle}\n${eventSubject}\n${action}${verdictText}${detailText}\n\nAbrir o trabalho: ${links.work}${prText}\n\nVocê recebe este e-mail porque é a operadora deste trabalho.\nNotificações: ${links.settings}\nDesativar estes e-mails: ${links.unsubscribe}`;
  const prHtml = code === "EV-11" && content.pullRequestUrl ? `<p><a href="${escapeEmailHtml(content.pullRequestUrl)}">Pull request</a></p>` : "";
  const html = `<main><p>${escapeEmailHtml(content.projectName)} · #${content.issueNumber} ${escapeEmailHtml(content.issueTitle)}</p><p>${escapeEmailHtml(eventSubject)}</p><p>${escapeEmailHtml(action)}</p>${verdictHtml}${detailHtml}${prHtml}<p><a href="${workLink}">Abrir o trabalho</a></p><footer><p>Você recebe este e-mail porque é a operadora deste trabalho.</p><p><a href="${escapeEmailHtml(links.settings)}">Notificações</a></p><p><a href="${escapeEmailHtml(links.unsubscribe)}">Desativar estes e-mails</a></p></footer></main>`;
  return { subject, html, text };
}
