import { telegramReply } from "./telegramUpdateLoop";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { TelegramLinkService } from "./telegramUpdateTypes";
import { TELEGRAM_TEXT_INSTRUCTION, TELEGRAM_UNLINKED_MESSAGE } from "./telegramCommands";
import type { TelegramQuestionMessagesDao } from "../../database/dao/telegramQuestionMessagesDao";
import type { TelegramAnswerService } from "./telegramAnswerService";
import { handleTelegramAnswerCallback } from "./telegramCallbackHandler";

type Log = (event: string, fields?: Record<string, string | null>) => void;
export type TelegramCallback = { id: string; from: { id: number }; data?: string; message?: { chat: { id: number; type: string }; text?: string } };
type Client = { answerCallbackQuery(input: { id: string; text?: string }): Promise<void> };

export async function handleTelegramCallback(input: { callback: TelegramCallback; links: TelegramLinksDao; service: TelegramLinkService; client: Client; log: Log; messages?: TelegramQuestionMessagesDao; answers?: TelegramAnswerService }) {
  const original = input.client;
  input = { ...input, client: { answerCallbackQuery: async (reply) => { await telegramReply(() => original.answerCallbackQuery(reply), input.log); } } };
  const callback = input.callback;
  const chat = callback.message?.chat;
  if (!chat) return input.log("telegram_update_ignored", { reason: "callback_without_message" });
  if (chat.type !== "private") return input.log("telegram_update_ignored", { reason: "group_chat" });
  if (input.messages && input.answers && callback.data?.match(/^[aco]:/)) return handleTelegramAnswerCallback({ ...input, messages: input.messages, answers: input.answers });
  if (callback.from.id !== chat.id) return input.client.answerCallbackQuery({ id: callback.id, text: TELEGRAM_UNLINKED_MESSAGE });
  const link = await input.links.findByChat(chat.id);
  const text = link ? TELEGRAM_TEXT_INSTRUCTION : TELEGRAM_UNLINKED_MESSAGE;
  return input.client.answerCallbackQuery({ id: callback.id, text });
}
