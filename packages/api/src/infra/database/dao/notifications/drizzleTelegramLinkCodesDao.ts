import { eq } from "drizzle-orm";
import type { TelegramLinkCodesDao } from "../../../../application/database/dao/telegramLinkCodesDao";
import type { Database } from "../../client";
import { telegramLinkCodes } from "../../schema";
import { users } from "../../schema";

export class DrizzleTelegramLinkCodesDao implements TelegramLinkCodesDao {
  constructor(private readonly database: Database) {}
  async upsert(input: { userId: string; codeHash: string; expiresAt: Date; createdAt: Date }) {
    await this.database.insert(telegramLinkCodes).values(input).onConflictDoUpdate({ target: telegramLinkCodes.userId, set: { codeHash: input.codeHash, expiresAt: input.expiresAt, createdAt: input.createdAt } });
  }
  async findByHash(codeHash: string) {
    const [row] = await this.database.select({ code: telegramLinkCodes, displayName: users.displayName, name: users.name }).from(telegramLinkCodes).innerJoin(users, eq(users.id, telegramLinkCodes.userId)).where(eq(telegramLinkCodes.codeHash, codeHash)).limit(1);
    return row ? { ...row.code, userName: row.displayName ?? row.name } : null;
  }
  async deleteByHash(codeHash: string) {
    await this.database.delete(telegramLinkCodes).where(eq(telegramLinkCodes.codeHash, codeHash));
  }
}
