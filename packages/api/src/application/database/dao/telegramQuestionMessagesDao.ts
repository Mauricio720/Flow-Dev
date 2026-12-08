export type TelegramQuestionDraft = { labels: string[]; other?: string; confirmed?: boolean; lastCallbackId?: string };
export type TelegramQuestionMessage = { id: string; requestId: string; questionKey: string; userId: string; chatId: number; messageId: number; promptMessageId: number | null; draft: TelegramQuestionDraft; state: "open" | "answered" | "closed"; createdAt: Date };
export type NewTelegramQuestionMessage = Omit<TelegramQuestionMessage, "createdAt" | "promptMessageId" | "state"> & { promptMessageId?: number | null; state?: TelegramQuestionMessage["state"]; createdAt?: Date };

export interface TelegramQuestionMessagesDao {
  insert(input: NewTelegramQuestionMessage): Promise<void>;
  findById(id: string): Promise<TelegramQuestionMessage | null>;
  findOpenByRequest(requestId: string): Promise<TelegramQuestionMessage[]>;
  updateDraft(id: string, draft: TelegramQuestionDraft): Promise<void>;
  markState(id: string, state: TelegramQuestionMessage["state"]): Promise<void>;
  findByReply(chatId: number, messageId: number): Promise<TelegramQuestionMessage | null>;
  setPromptMessageId(id: string, messageId: number): Promise<void>;
  listOpenWithResolvedRequest(limit: number): Promise<Array<{ message: TelegramQuestionMessage; requestStatus: string; answer: unknown }>>;
}
