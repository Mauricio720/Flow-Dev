import type { Question } from "../../terminal/sessionInteraction";
import { telegramConfirmCallback, telegramOptionCallback, telegramOtherCallback } from "./telegramCallbackData";

type TelegramButton = { label: string; data: string };

const TELEGRAM_MESSAGE_LIMIT = 4096;
const SECRET_FOOTER = "Pergunta sigilosa: responda no Flow Dev";
const LONG_FOOTER = "Pergunta longa demais para o Telegram: responda no Flow Dev";

type TelegramWork = { projectName: string; issueNumber: number; issueTitle: string; workUrl: string };
export type TelegramQuestionInput = { messageRowId: string; question: Question; requestHasSecret?: boolean; draft: { labels: string[]; other?: string } } & ({ work: TelegramWork; messageText?: never } | { messageText: string; work?: never });

export function buildTelegramQuestion({ messageRowId, question, draft, work, messageText, requestHasSecret }: TelegramQuestionInput) {
  const text = messageText ?? questionText(question, work!);
  if (question.secret || requestHasSecret) return { text: appendWithinLimit(text, SECRET_FOOTER), buttons: [] as TelegramButton[][] };
  if (text.length > TELEGRAM_MESSAGE_LIMIT) return { text: appendWithinLimit(text, LONG_FOOTER), buttons: [] as TelegramButton[][] };
  return { text, buttons: questionButtons(messageRowId, question, draft) };
}

function questionText(question: Question, work: TelegramWork) {
  const options = question.options.map((option) => `${option.label} — ${option.description}${option.preview ? `\n${option.preview}` : ""}`).join("\n");
  return [`Flow Dev · #${work.issueNumber} ${work.issueTitle}`, work.projectName, question.header, question.question, options, `Abrir o trabalho: ${work.workUrl}`].filter(Boolean).join("\n");
}

function questionButtons(id: string, question: Question, draft: TelegramQuestionInput["draft"]) {
  const options = question.options.map((option, index) => ({ label: `${question.multiSelect && draft.labels.includes(option.label) ? "✓ " : ""}${option.label}`, data: telegramOptionCallback(id, index) }));
  if (question.multiSelect) options.push({ label: "Confirmar", data: telegramConfirmCallback(id) });
  if (question.allowOther) options.push({ label: "Outra resposta", data: telegramOtherCallback(id) });
  return options.map((option) => [option]);
}

function appendWithinLimit(text: string, footer: string) {
  const suffix = `\n${footer}`;
  return `${text.slice(0, TELEGRAM_MESSAGE_LIMIT - suffix.length)}${suffix}`;
}
