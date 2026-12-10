import type { ChannelMessage, ChannelSender } from "../../application/notifications/channelSender";
import type { TelegramQuestionMessagesDao } from "../../application/database/dao/telegramQuestionMessagesDao";
import type { Question } from "../../application/terminal/sessionInteraction";
import { TelegramBotClient } from "./telegramBotClient";
import { sendTelegramQuestions } from "./telegramQuestionSending";
import { TelegramClientError } from "../../application/notifications/telegramClientError";

export class TelegramSender implements ChannelSender {
  constructor(private readonly client: TelegramBotClient, private readonly messages?: TelegramQuestionMessagesDao) {}
  async send(message: ChannelMessage) {
    const detail = message.telegram?.detail as { kind?: string; requestId?: string; questions?: Question[] } | undefined;
    if (detail?.kind === "question" && detail.requestId && detail.questions && this.messages && message.telegram) return sendTelegramQuestions({ client: this.client, messages: this.messages, chatId: message.to, progress: message.telegram.questionProgress, context: { requestId: detail.requestId, questions: detail.questions, userId: message.telegram.userId, work: message.telegram.work } });
    try { return await this.client.sendMessage({ chatId: message.to, text: message.html, format: "html" }); }
    catch (error) {
      if (!(error instanceof TelegramClientError) || error.failure.code !== "bad_format") throw error;
      const sent = await this.client.sendMessage({ chatId: message.to, text: message.text, format: "plain" });
      return { ...sent, formatFallback: true };
    }
  }
}
