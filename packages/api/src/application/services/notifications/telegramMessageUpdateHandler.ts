import { telegramReply } from "./telegramUpdateLoop";
import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { TelegramLinkService } from "./telegramUpdateTypes";
import { parseTelegramCommand, TELEGRAM_CHAT_TAKEN_MESSAGE, TELEGRAM_CONNECT_INSTRUCTION, TELEGRAM_LINKED_MESSAGE, TELEGRAM_LINK_EXPIRED_MESSAGE, TELEGRAM_TEXT_INSTRUCTION, TELEGRAM_UNLINKED_CONFIRMATION, TELEGRAM_UNLINKED_MESSAGE, telegramDisplayName } from "./telegramCommands";
import { handleTelegramText } from "./telegramTextHandler";
import type { TelegramQuestionMessagesDao } from "../../database/dao/telegramQuestionMessagesDao";
import type { TelegramAnswerService } from "./telegramAnswerService";

type Log = (event: string, fields?: Record<string, string | null>) => void;
export type TelegramMessage = { message_id: number; chat: { id: number; type: string }; from?: { id: number; username?: string; first_name?: string }; text?: string; reply_to_message?: { message_id: number } };
type Client = { sendMessage(input: { chatId: number; text: string }): Promise<unknown> };

export async function handleTelegramMessage(input: { message: TelegramMessage; links: TelegramLinksDao; service: TelegramLinkService; client: Client; log: Log; messages?: TelegramQuestionMessagesDao; answers?: TelegramAnswerService }) {
  const original = input.client;
  input = { ...input, client: { sendMessage: (reply) => telegramReply(() => original.sendMessage(reply), input.log) } };
  const { message } = input;
  if (message.chat.type !== "private") return input.log("telegram_update_ignored", { reason: "group_chat" });
  if (!message.from || message.from.id !== message.chat.id) return input.log("telegram_update_ignored", { reason: "sender_mismatch" });
  const text = message.text?.trim() ?? "";
  const command = parseTelegramCommand(text);
  if (command.command === "start") return handleStart(input, command.code);
  if (command.command === "stop") return handleStop(input);
  const link = await input.links.findByChat(message.chat.id);
  if (link && input.messages && input.answers) return handleTelegramText({ ...input, messages: input.messages, answers: input.answers });
  const response = link ? TELEGRAM_TEXT_INSTRUCTION : TELEGRAM_CONNECT_INSTRUCTION;
  return input.client.sendMessage({ chatId: message.chat.id, text: response });
}

async function handleStart(input: { message: TelegramMessage; service: TelegramLinkService; client: Client; log: Log }, code: string) {
  const user = input.message.from!;
  const result = await input.service.consumeStart({ chatId: input.message.chat.id, fromId: user.id, displayName: telegramDisplayName(user), code });
  if (result === "expired") return input.client.sendMessage({ chatId: input.message.chat.id, text: TELEGRAM_LINK_EXPIRED_MESSAGE });
  if (result === "chat_taken") return input.client.sendMessage({ chatId: input.message.chat.id, text: TELEGRAM_CHAT_TAKEN_MESSAGE });
  input.log("telegram_linked");
  const link = await input.service.findByChat(input.message.chat.id);
  return input.client.sendMessage({ chatId: input.message.chat.id, text: TELEGRAM_LINKED_MESSAGE(link?.userName ?? "sua conta") });
}

async function handleStop(input: { message: TelegramMessage; service: TelegramLinkService; client: Client; log: Log }) {
  const removed = await input.service.unlinkChat(input.message.chat.id);
  if (!removed) return input.client.sendMessage({ chatId: input.message.chat.id, text: TELEGRAM_UNLINKED_MESSAGE });
  input.log("telegram_unlinked");
  return input.client.sendMessage({ chatId: input.message.chat.id, text: TELEGRAM_UNLINKED_CONFIRMATION });
}
