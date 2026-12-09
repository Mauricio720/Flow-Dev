import { and, eq, ne, or } from "drizzle-orm";
import type { NewTelegramQuestionMessage, TelegramQuestionDraft, TelegramQuestionMessage, TelegramQuestionMessagesDao } from "../../../../application/database/dao/telegramQuestionMessagesDao";
import type { Database } from "../../client";
import { taskTerminalRequests, telegramQuestionMessages } from "../../schema";

export class DrizzleTelegramQuestionMessagesDao implements TelegramQuestionMessagesDao {
  constructor(private readonly database: Database) {}
  async insert(input: NewTelegramQuestionMessage) {
    await this.database.insert(telegramQuestionMessages).values(input).onConflictDoNothing();
  }
  async findById(id: string) {
    const [row] = await this.database.select().from(telegramQuestionMessages).where(eq(telegramQuestionMessages.id, id)).limit(1);
    return (row as TelegramQuestionMessage | undefined) ?? null;
  }
  async findOpenByRequest(requestId: string) {
    const rows = await this.database.select().from(telegramQuestionMessages).where(and(eq(telegramQuestionMessages.requestId, requestId), eq(telegramQuestionMessages.state, "open")));
    return rows as TelegramQuestionMessage[];
  }
  async updateDraft(id: string, draft: TelegramQuestionDraft) {
    await this.database.update(telegramQuestionMessages).set({ draft }).where(and(eq(telegramQuestionMessages.id, id), eq(telegramQuestionMessages.state, "open")));
  }
  async markState(id: string, state: TelegramQuestionMessage["state"]) {
    await this.database.update(telegramQuestionMessages).set({ state }).where(eq(telegramQuestionMessages.id, id));
  }
  async findByReply(chatId: number, messageId: number) {
    const [row] = await this.database.select().from(telegramQuestionMessages).where(and(eq(telegramQuestionMessages.chatId, chatId), eq(telegramQuestionMessages.state, "open"), or(eq(telegramQuestionMessages.messageId, messageId), eq(telegramQuestionMessages.promptMessageId, messageId)))).limit(1);
    return (row as TelegramQuestionMessage | undefined) ?? null;
  }
  async setPromptMessageId(id: string, messageId: number) {
    await this.database.update(telegramQuestionMessages).set({ promptMessageId: messageId }).where(and(eq(telegramQuestionMessages.id, id), eq(telegramQuestionMessages.state, "open")));
  }
  async listOpenWithResolvedRequest(limit: number) {
    const rows = await this.database.select({ message: telegramQuestionMessages, requestStatus: taskTerminalRequests.status, answer: taskTerminalRequests.answer }).from(telegramQuestionMessages).innerJoin(taskTerminalRequests, eq(taskTerminalRequests.id, telegramQuestionMessages.requestId)).where(and(eq(telegramQuestionMessages.state, "open"), ne(taskTerminalRequests.status, "pending"))).limit(limit);
    return rows as Array<{ message: TelegramQuestionMessage; requestStatus: string; answer: unknown }>;
  }
}
