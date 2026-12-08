import type { TelegramLink } from "../../database/dao/telegramLinksDao";

export type TelegramLinkService = {
  consumeStart(input: { chatId: number; fromId: number; displayName: string; code: string }): Promise<"linked" | "expired" | "chat_taken">;
  unlinkChat(chatId: number): Promise<boolean>;
  findByChat(chatId: number): Promise<TelegramLink | null>;
};
