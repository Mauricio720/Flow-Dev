import type { TelegramLinksDao } from "../../database/dao/telegramLinksDao";
import type { TelegramLinkService } from "./telegramUpdateTypes";
import { handleTelegramCallback } from "./telegramCallbackUpdateHandler";
import { handleTelegramMessage } from "./telegramMessageUpdateHandler";
import type { TelegramCallback } from "./telegramCallbackUpdateHandler";
import type { TelegramMessage } from "./telegramMessageUpdateHandler";
import type { TelegramQuestionMessagesDao } from "../../database/dao/telegramQuestionMessagesDao";
import type { TelegramAnswerService } from "./telegramAnswerService";

type Log = (event: string, fields?: Record<string, string | null>) => void;
type Client = { sendMessage(input: { chatId: number; text: string }): Promise<unknown>; answerCallbackQuery(input: { id: string; text?: string }): Promise<void> };

export function createTelegramUpdateHandler(input: { links: TelegramLinksDao; service: TelegramLinkService; client: Client; log: Log; messages?: TelegramQuestionMessagesDao; answers?: TelegramAnswerService }) {
  return {
    handle: async (update: unknown): Promise<void> => {
      const record = asRecord(update);
      if (record && "message" in record) {
        const message = asMessage(record.message);
        if (message) { await handleTelegramMessage({ message, ...input }); return; }
      }
      if (record && "callback_query" in record) {
        const callback = asCallback(record.callback_query);
        if (callback) { await handleTelegramCallback({ callback, ...input }); return; }
      }
      input.log("telegram_update_ignored", { reason: "unsupported_update" });
    },
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : null;
}

function asMessage(value: unknown): TelegramMessage | null {
  const record = asRecord(value);
  const chat = asRecord(record?.chat);
  if (!record || !chat || typeof record.message_id !== "number" || typeof chat.id !== "number" || typeof chat.type !== "string") return null;
  const from = asRecord(record.from);
  const reply = asRecord(record.reply_to_message);
  return { message_id: record.message_id, chat: { id: chat.id, type: chat.type }, ...(from && typeof from.id === "number" ? { from: { id: from.id, ...(typeof from.username === "string" ? { username: from.username } : {}), ...(typeof from.first_name === "string" ? { first_name: from.first_name } : {}) } } : {}), ...(typeof record.text === "string" ? { text: record.text } : {}), ...(typeof reply?.message_id === "number" ? { reply_to_message: { message_id: reply.message_id } } : {}) };
}

function asCallback(value: unknown): TelegramCallback | null {
  const record = asRecord(value);
  const from = asRecord(record?.from);
  const message = asRecord(record?.message);
  const chat = asRecord(message?.chat);
  if (!record || typeof record.id !== "string" || typeof from?.id !== "number") return null;
  return { id: record.id, from: { id: from.id }, ...(typeof record.data === "string" ? { data: record.data } : {}), ...(chat && typeof chat.id === "number" && typeof chat.type === "string" ? { message: { chat: { id: chat.id, type: chat.type }, ...(typeof message?.text === "string" ? { text: message.text } : {}) } } : {}) };
}
