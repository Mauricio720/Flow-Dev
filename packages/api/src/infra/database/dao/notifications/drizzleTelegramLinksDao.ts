import { eq } from "drizzle-orm";
import type { TelegramLink, TelegramLinksDao } from "../../../../application/database/dao/telegramLinksDao";
import type { Database } from "../../client";
import { users, userTelegramLinks } from "../../schema";

export class DrizzleTelegramLinksDao implements TelegramLinksDao {
  constructor(private readonly database: Database) {}
  async findByUser(userId: string) {
    const [row] = await this.database.select({ link: userTelegramLinks, displayName: users.displayName, name: users.name }).from(userTelegramLinks).innerJoin(users, eq(users.id, userTelegramLinks.userId)).where(eq(userTelegramLinks.userId, userId)).limit(1);
    return row ? { ...row.link, userName: row.displayName ?? row.name } : null;
  }
  async findByChat(chatId: number) {
    const [row] = await this.database.select({ link: userTelegramLinks, displayName: users.displayName, name: users.name }).from(userTelegramLinks).innerJoin(users, eq(users.id, userTelegramLinks.userId)).where(eq(userTelegramLinks.chatId, chatId)).limit(1);
    return row ? { ...row.link, userName: row.displayName ?? row.name } : null;
  }
  async link(input: TelegramLink) {
    try {
      await this.database.insert(userTelegramLinks).values({ userId: input.userId, chatId: input.chatId, displayName: input.displayName, linkedAt: input.linkedAt }).onConflictDoUpdate({ target: userTelegramLinks.userId, set: { chatId: input.chatId, displayName: input.displayName, linkedAt: input.linkedAt } });
      return true;
    } catch (error) {
      if (isUniqueConflict(error)) return false;
      throw error;
    }
  }
  async unlink(userId: string) {
    const [row] = await this.database.delete(userTelegramLinks).where(eq(userTelegramLinks.userId, userId)).returning();
    return row ?? null;
  }
}

function isUniqueConflict(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
