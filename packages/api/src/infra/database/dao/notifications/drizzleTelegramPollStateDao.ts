import { eq } from "drizzle-orm";
import type { TelegramPollStateDao } from "../../../../application/database/dao/telegramPollStateDao";
import type { Database } from "../../client";
import { telegramPollState } from "../../schema";

const STATE_ID = 1;

export class DrizzleTelegramPollStateDao implements TelegramPollStateDao {
  constructor(private readonly database: Database) {}
  async readOffset() {
    const [row] = await this.database.select({ offset: telegramPollState.offset }).from(telegramPollState).where(eq(telegramPollState.id, STATE_ID)).limit(1);
    return row?.offset ?? 0;
  }
  async saveOffset(offset: number, at: Date) {
    await this.database.insert(telegramPollState).values({ id: STATE_ID, offset, updatedAt: at }).onConflictDoUpdate({ target: telegramPollState.id, set: { offset, updatedAt: at } });
  }
}
