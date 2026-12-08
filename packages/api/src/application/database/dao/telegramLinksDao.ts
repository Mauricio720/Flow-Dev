export type TelegramLink = { userId: string; chatId: number; displayName: string; linkedAt: Date; userName?: string };

export interface TelegramLinksDao {
  findByUser(userId: string): Promise<TelegramLink | null>;
  findByChat(chatId: number): Promise<TelegramLink | null>;
  link(input: TelegramLink): Promise<boolean>;
  unlink(userId: string): Promise<TelegramLink | null>;
}
