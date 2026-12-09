import { isTelegramAnswerRefusal, telegramReply } from "./telegramUpdateLoop";
import { TelegramClientError } from "../../notifications/telegramClientError";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { TelegramQuestionMessagesDao } from "../../database/dao/telegramQuestionMessagesDao";
import type { TelegramAnswerService } from "./telegramAnswerService";
import { telegramAnswerRefusal } from "./telegramAnswerRefusal";
import type { TelegramCallback } from "./telegramCallbackUpdateHandler";

type Log = (event: string, fields?: Record<string, string | null>) => void;
type Input = { callback: TelegramCallback; links: TelegramLinksDao; messages: TelegramQuestionMessagesDao; answers: TelegramAnswerService; client: { answerCallbackQuery(input: { id: string; text?: string }): Promise<void> }; log: Log };

export async function handleTelegramAnswerCallback(input: Input) {
  const { callback } = input;
  const chatId = callback.message?.chat.id;
  if (!chatId || !callback.data) return input.client.answerCallbackQuery({ id: callback.id });
  const link = await input.links.findByChat(chatId);
  const parsed = parse(callback.data);
  const row = parsed ? await input.messages.findById(parsed.id) : null;
  if (!link || !row || link.userId !== row.userId || link.chatId !== chatId || callback.from.id !== chatId) return input.client.answerCallbackQuery({ id: callback.id, text: "Este chat não está conectado ao Flow Dev" });
  try {
    const response = parsed!.action === "choice" ? await input.answers.applyChoice(row, parsed!.index!, { id: callback.id, text: callback.message?.text }) : parsed!.action === "confirm" ? await input.answers.confirm(row) : await input.answers.startOther(row);
    await input.client.answerCallbackQuery({ id: callback.id, text: response });
  } catch (error) {
    if (error instanceof TelegramClientError) return telegramReply(() => Promise.reject(error), input.log);
    if (!isTelegramAnswerRefusal(error)) throw error;
    const refusal = telegramAnswerRefusal(error);
    input.log("telegram_answer_refused", { code: refusal.code });
    await input.client.answerCallbackQuery({ id: callback.id, text: refusal.text });
  }
}

function parse(data: string): { action: "choice" | "confirm" | "other"; id: string; index?: number } | null {
  const choice = /^a:([^:]+):(\d+)$/.exec(data);
  if (choice) return { action: "choice", id: choice[1]!, index: Number(choice[2]) };
  const action = /^([co]):([^:]+)$/.exec(data);
  return action ? { action: action[1] === "c" ? "confirm" : "other", id: action[2]! } : null;
}
