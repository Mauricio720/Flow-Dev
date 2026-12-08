import type { TelegramQuestionMessagesDao } from "../../application/database/dao/telegramQuestionMessagesDao";
import type { Question } from "../../application/terminal/sessionInteraction";
import { buildTelegramQuestion } from "../../application/services/notifications/telegramMessageQuestion";
import { TelegramBotClient } from "./telegramBotClient";

type QuestionProgress = { sentKeys: string[]; record(questionKey: string): Promise<void> };
type QuestionContext = { requestId: string; questions: Question[]; userId: string; work: { projectName: string; issueNumber: number; issueTitle: string; workUrl: string } };

export async function sendTelegramQuestions(input: { client: TelegramBotClient; messages: TelegramQuestionMessagesDao; chatId: string; progress?: QuestionProgress; context: QuestionContext }) {
  const existing = await input.messages.findOpenByRequest(input.context.requestId);
  const providerIds: string[] = [];
  for (const question of input.context.questions) {
    const questionKey = question.id ?? question.question;
    if (input.progress?.sentKeys.includes(questionKey)) continue;
    if (existing.some((row) => row.questionKey === questionKey && String(row.chatId) === input.chatId)) continue;
    const message = await sendQuestion(input, question, questionKey);
    providerIds.push(message);
  }
  return { providerId: providerIds.join(",") || `questions:${input.context.requestId}` };
}

async function sendQuestion(input: { client: TelegramBotClient; messages: TelegramQuestionMessagesDao; chatId: string; progress?: QuestionProgress; context: QuestionContext }, question: Question, questionKey: string) {
  const id = crypto.randomUUID();
  const built = buildTelegramQuestion({ messageRowId: id, question, requestHasSecret: input.context.questions.some((item) => item.secret), draft: { labels: [] }, work: input.context.work });
  const sent = await input.client.sendMessage({ chatId: input.chatId, text: built.text, ...(built.buttons.length ? { buttons: built.buttons } : {}) });
  if (!built.buttons.length) await input.progress?.record(questionKey);
  if (built.buttons.length) await input.messages.insert({ id, requestId: input.context.requestId, questionKey, userId: input.context.userId, chatId: Number(input.chatId), messageId: Number(sent.providerId), draft: { labels: [] } });
  return sent.providerId;
}
