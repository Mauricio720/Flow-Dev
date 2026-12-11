import { TelegramClientError } from "../../application/notifications/telegramClientError";
import type { TelegramConfig } from "./telegramConfig";
import { translateTelegramError } from "./telegramErrorTranslation";

export type TelegramButton = { label: string; data: string };
type TelegramResponse = { ok: true; result?: unknown };
type ClientConfig = TelegramConfig & { fetcher?: typeof fetch };
type TelegramFormat = "html" | "plain";

function parseMode(format?: TelegramFormat) {
  return format === "html" ? "HTML" : undefined;
}

export class TelegramBotClient {
  private readonly fetcher: typeof fetch;
  private readonly apiUrl: string;
  constructor(private readonly config: ClientConfig) {
    this.fetcher = config.fetcher ?? fetch;
    this.apiUrl = config.apiUrl.replace(/\/$/, "");
  }
  async sendMessage(input: { chatId: number | string; text: string; buttons?: TelegramButton[][]; forceReply?: boolean; format?: TelegramFormat }) {
    const markup = input.forceReply ? { force_reply: true } : input.buttons ? { inline_keyboard: keyboard(input.buttons) } : undefined;
    const result = await this.call("sendMessage", { chat_id: input.chatId, text: input.text, ...(parseMode(input.format) ? { parse_mode: parseMode(input.format) } : {}), ...(markup ? { reply_markup: markup } : {}) });
    const messageId = (result as { message_id?: unknown } | undefined)?.message_id;
    if (typeof messageId !== "number" && typeof messageId !== "string") throw new TelegramClientError({ code: "rejected", transient: false });
    return { providerId: String(messageId) };
  }
  async editMessageText(input: { chatId: number | string; messageId: number | string; text: string; removeButtons?: boolean; buttons?: TelegramButton[][]; format?: TelegramFormat }) {
    const markup = input.removeButtons ? [] : input.buttons ? keyboard(input.buttons) : undefined;
    await this.call("editMessageText", { chat_id: input.chatId, message_id: input.messageId, text: input.text, ...(parseMode(input.format) ? { parse_mode: parseMode(input.format) } : {}), ...(markup ? { reply_markup: { inline_keyboard: markup } } : {}) });
  }
  async answerCallbackQuery(input: { id: string; text?: string }) {
    await this.call("answerCallbackQuery", { callback_query_id: input.id, ...(input.text ? { text: input.text } : {}) });
  }
  async getUpdates(input: { offset?: number; timeoutSeconds: number }) {
    const result = await this.call("getUpdates", { timeout: input.timeoutSeconds, ...(input.offset === undefined ? {} : { offset: input.offset }) });
    if (!Array.isArray(result)) throw new TelegramClientError({ code: "rejected", transient: false });
    return result;
  }
  private async call(method: string, body: Record<string, unknown>) {
    let response: Response;
    try { response = await this.fetcher(`${this.apiUrl}/bot${this.config.token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
    catch { throw new TelegramClientError({ code: "network", transient: true }); }
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new TelegramClientError(translateTelegramError({ status: response.status, method, retryAfter: retryAfter(payload), description: description(payload) }));
    if (!isTelegramResponse(payload)) throw new TelegramClientError({ code: "rejected", transient: false });
    return payload.result;
  }
}

function isTelegramResponse(payload: unknown): payload is TelegramResponse {
  return typeof payload === "object" && payload !== null && "ok" in payload && payload.ok === true;
}

function retryAfter(payload: unknown) {
  if (typeof payload !== "object" || payload === null || !("parameters" in payload) || typeof payload.parameters !== "object" || payload.parameters === null || !("retry_after" in payload.parameters)) return undefined;
  const value = payload.parameters.retry_after;
  return typeof value === "number" ? value : undefined;
}

function description(payload: unknown) {
  return typeof payload === "object" && payload !== null && "description" in payload && typeof payload.description === "string" ? payload.description : undefined;
}

function keyboard(buttons: TelegramButton[][]) {
  return buttons.map((row) => row.map((button) => ({ text: button.label, callback_data: button.data })));
}
