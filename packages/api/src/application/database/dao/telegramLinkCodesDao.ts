export type TelegramLinkCode = { userId: string; codeHash: string; expiresAt: Date; userName: string };

export interface TelegramLinkCodesDao {
  upsert(input: Omit<TelegramLinkCode, "userName"> & { createdAt: Date }): Promise<void>;
  findByHash(codeHash: string): Promise<TelegramLinkCode | null>;
  deleteByHash(codeHash: string): Promise<void>;
}
