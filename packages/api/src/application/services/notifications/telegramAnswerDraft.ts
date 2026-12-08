import type { TelegramQuestionMessage } from "../../database/dao/telegramQuestionMessagesDao";

export function toggleTelegramAnswer(row: TelegramQuestionMessage, label: string, multi: boolean) {
  const labels = row.draft.labels;
  if (!multi) return { labels: [label] };
  return { labels: labels.includes(label) ? labels.filter((item) => item !== label) : [...labels, label] };
}

export function answerDraftComplete(rows: TelegramQuestionMessage[]) {
  return rows.every((row) => (row.draft.labels.length > 0 || Boolean(row.draft.other)) && row.draft.confirmed !== false);
}
