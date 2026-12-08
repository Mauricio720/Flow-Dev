import { isTelegramAnswerRefusal } from "./telegramUpdateLoop";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { TelegramQuestionMessagesDao } from "../../database/dao/telegramQuestionMessagesDao";
import type { TelegramMessage } from "./telegramMessageUpdateHandler";
import type { TelegramAnswerService } from "./telegramAnswerService";
import { telegramAnswerRefusal } from "./telegramAnswerRefusal";
import { TELEGRAM_TEXT_INSTRUCTION, TELEGRAM_UNLINKED_MESSAGE } from "./telegramCommands";

type Log = (event: string, fields?: Record<string, string | null>) => void;
type Input = { message: TelegramMessage; links: TelegramLinksDao; messages: TelegramQuestionMessagesDao; answers: TelegramAnswerService; client: { sendMessage(input: { chatId: number; text: string }): Promise<unknown> }; log: Log };

export async function handleTelegramText(input: Input) {
  const { message } = input;
  const link = await input.links.findByChat(message.chat.id);
  if (!link || message.from?.id !== message.chat.id) return input.client.sendMessage({ chatId: message.chat.id, text: TELEGRAM_UNLINKED_MESSAGE });
  if (!message.reply_to_message || !message.text) return input.client.sendMessage({ chatId: message.chat.id, text: TELEGRAM_TEXT_INSTRUCTION });
  const row = await input.messages.findByReply(message.chat.id, message.reply_to_message.message_id);
  if (!row) return input.client.sendMessage({ chatId: message.chat.id, text: TELEGRAM_TEXT_INSTRUCTION });
  if (row.userId !== link.userId) return input.client.sendMessage({ chatId: message.chat.id, text: TELEGRAM_UNLINKED_MESSAGE });
  return applyReply(input, row, message.text);
}

async function applyReply(input: Input, row: NonNullable<Awaited<ReturnType<TelegramQuestionMessagesDao["findByReply"]>>>, text: string) {
  try {
    await input.answers.applyOther(row, text);
    return input.client.sendMessage({ chatId: row.chatId, text: "Resposta recebida" });
  } catch (error) {
    if (!isTelegramAnswerRefusal(error)) throw error;
    const refusal = telegramAnswerRefusal(error);
    input.log("telegram_answer_refused", { code: refusal.code });
    return input.client.sendMessage({ chatId: row.chatId, text: refusal.text });
  }
}
