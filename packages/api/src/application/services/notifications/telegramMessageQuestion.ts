import type { Question } from "../../terminal/sessionInteraction";
import { escapeAgentHtml } from "./agentTextEscape";
import { TELEGRAM_TEXT_LIMIT, type TelegramText } from "./telegramText";
import { telegramConfirmCallback, telegramOptionCallback, telegramOtherCallback } from "./telegramCallbackData";

type TelegramButton = { label: string; data: string };
const SECRET_FOOTER = "Pergunta sigilosa: responda no Flow Dev";
const LONG_FOOTER = "Pergunta longa demais para o Telegram: responda no Flow Dev";

type TelegramWork = { projectName: string; issueNumber: number; issueTitle: string; workUrl: string };
export type TelegramQuestionInput = { messageRowId: string; question: Question; requestHasSecret?: boolean; draft: { labels: string[]; other?: string } } & ({ work: TelegramWork; messageText?: never } | { messageText: string; work?: never });

export function buildTelegramQuestion({ messageRowId, question, draft, work, messageText, requestHasSecret }: TelegramQuestionInput) {
  if (messageText !== undefined) return { text: literalText(messageText), buttons: questionButtons(messageRowId, question, draft) };
  if (question.secret || requestHasSecret) return { text: secretQuestion(work!), buttons: [] as TelegramButton[][] };
  const full = questionText(question, work!);
  if (full.plain.length > TELEGRAM_TEXT_LIMIT) return { text: longQuestion(question, work!), buttons: [] as TelegramButton[][] };
  return { text: full, buttons: questionButtons(messageRowId, question, draft) };
}

function questionText(question: Question, work: TelegramWork): TelegramText {
  const lines = [`<b>${escapeAgentHtml(workTitle(work))}</b>`, escapeAgentHtml(work.projectName), `<b>${escapeAgentHtml(question.header)}</b>`, escapeAgentHtml(question.question), ...question.options.flatMap(renderOption), `Abrir o trabalho: ${escapeAgentHtml(work.workUrl)}`].filter(Boolean);
  const plain = [workTitle(work), work.projectName, question.header, question.question, ...question.options.flatMap(plainOption), `Abrir o trabalho: ${work.workUrl}`].filter(Boolean);
  return { html: lines.join("\n"), plain: plain.join("\n") };
}

function renderOption(option: Question["options"][number]) {
  return [`• <b>${escapeAgentHtml(option.label)}</b> — ${escapeAgentHtml(option.description)}`, option.preview ? `<pre>${escapeAgentHtml(option.preview)}</pre>` : ""].filter(Boolean);
}

function plainOption(option: Question["options"][number]) {
  return [`• ${option.label} — ${option.description}`, option.preview].filter(Boolean);
}

function secretQuestion(work: TelegramWork): TelegramText {
  return { html: `<b>${escapeAgentHtml(workTitle(work))}</b>\n${escapeAgentHtml(work.projectName)}\n<i>${SECRET_FOOTER}</i>`, plain: `${workTitle(work)}\n${work.projectName}\n${SECRET_FOOTER}` };
}

function longQuestion(question: Question, work: TelegramWork): TelegramText {
  const prefixHtml = `<b>${escapeAgentHtml(workTitle(work))}</b>\n${escapeAgentHtml(work.projectName)}\n<b>${escapeAgentHtml(question.header)}</b>\n`;
  const prefixPlain = `${workTitle(work)}\n${work.projectName}\n${question.header}\n`;
  const body = [question.question, ...question.options.flatMap(plainOption)].filter(Boolean).join("\n");
  const warning = `\n<i>${LONG_FOOTER}</i>`;
  const available = TELEGRAM_TEXT_LIMIT - prefixPlain.length - LONG_FOOTER.length - 1;
  const truncatedBody = body.slice(0, Math.max(0, available));
  return { html: `${prefixHtml}${escapeAgentHtml(truncatedBody)}${warning}`, plain: `${prefixPlain}${truncatedBody}\n${LONG_FOOTER}` };
}

function literalText(text: string): TelegramText {
  return { html: escapeAgentHtml(text), plain: text };
}

function workTitle(work: TelegramWork) {
  return `Flow Dev · #${work.issueNumber} ${work.issueTitle}`;
}

function questionButtons(id: string, question: Question, draft: TelegramQuestionInput["draft"]) {
  const options = question.options.map((option, index) => ({ label: `${question.multiSelect && draft.labels.includes(option.label) ? "✓ " : ""}${option.label}`, data: telegramOptionCallback(id, index) }));
  if (question.multiSelect) options.push({ label: "Confirmar", data: telegramConfirmCallback(id) });
  if (question.allowOther) options.push({ label: "Outra resposta", data: telegramOtherCallback(id) });
  return options.map((option) => [option]);
}
