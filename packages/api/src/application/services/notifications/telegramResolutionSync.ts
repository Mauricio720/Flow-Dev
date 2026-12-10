import type { TelegramQuestionMessage, TelegramQuestionMessagesDao } from "../../database/dao/telegramQuestionMessagesDao";
import { buildTelegramResolution } from "./telegramMessageResolution";
import { TelegramClientError } from "../../notifications/telegramClientError";

type Client = { editMessageText(input: { chatId: number; messageId: number; text: string; removeButtons: boolean; format?: "html" | "plain" }): Promise<void> };
type Log = (event: string, fields?: Record<string, string | null>) => void;
type Resolved = { message: TelegramQuestionMessage; requestStatus: string; answer: unknown };
const BATCH_SIZE = 100;

export class TelegramResolutionSync {
  constructor(private readonly messages: TelegramQuestionMessagesDao, private readonly client: Client, private readonly log: Log) {}
  async runOnce() {
    const rows = await this.messages.listOpenWithResolvedRequest(BATCH_SIZE);
    for (const row of rows) await this.sync(row);
  }
  private async sync(row: Resolved) {
    const resolved = resolution(row);
    const message = buildTelegramResolution(resolved.kind, resolved.label);
    try {
      await this.editMessage(row.message.chatId, row.message.messageId, message.text);
      await this.messages.markState(row.message.id, resolved.kind === "closed" ? "closed" : "answered");
    } catch {
      this.log("telegram_resolution_sync_failed", { code: "edit_failed" });
    }
  }
  private async editMessage(chatId: number, messageId: number, text: { html: string; plain: string }) {
    try { await this.client.editMessageText({ chatId, messageId, text: text.html, removeButtons: true, format: "html" }); }
    catch (error) {
      if (!(error instanceof TelegramClientError) || error.failure.code !== "bad_format") throw error;
      await this.client.editMessageText({ chatId, messageId, text: text.plain, removeButtons: true, format: "plain" });
      this.log("telegram_format_fallback", { code: "resolution" });
    }
  }
}

function resolution(row: Resolved): { kind: "answered" | "answered_in_app" | "closed"; label?: string } {
  if (row.requestStatus !== "answered") return { kind: "closed" };
  const answers = objectValue(row.answer)?.answers;
  const value = objectValue(answers)?.[row.message.questionKey];
  if (!matchesDraft(row.message, value)) return { kind: "answered_in_app" };
  return { kind: "answered", label: displayValue(value) };
}

function matchesDraft(message: TelegramQuestionMessage, value: unknown) {
  const values = [...message.draft.labels, ...(message.draft.other ? [message.draft.other] : [])];
  return Array.isArray(value) ? JSON.stringify(value) === JSON.stringify(values) : values.length === 1 && value === values[0];
}

function displayValue(value: unknown): string {
  return Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : "";
}

function objectValue(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : null;
}
