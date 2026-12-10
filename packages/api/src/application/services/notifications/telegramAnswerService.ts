import type { TelegramQuestionMessagesDao, TelegramQuestionMessage } from "../../database/dao/telegramQuestionMessagesDao";
import type { SessionRequestDao } from "../../terminal/sessionInteractionPorts";
import type { TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { SessionRequestController } from "../../../controllers/sessionRequestController";
import type { QuestionPayload, QuestionAnswerInput } from "../../terminal/sessionInteraction";
import { TaskError } from "../tasks/taskErrors";
import { answerDraftComplete, toggleTelegramAnswer } from "./telegramAnswerDraft";
import { buildTelegramQuestion } from "./telegramMessageQuestion";
import { telegramReply } from "./telegramUpdateLoop";
import { MAX_FREE_TEXT_LENGTH } from "../terminal/sessionInteractionLimits";

type Log = (event: string, fields?: Record<string, string | null>) => void;
type Deps = { messages: TelegramQuestionMessagesDao; requests: SessionRequestDao; sessions: TerminalSessionDao; controller: SessionRequestController; client: { sendMessage(input: { chatId: number; text: string; forceReply?: boolean }): Promise<{ providerId: string }>; editMessageText(input: { chatId: number; messageId: number; text: string; buttons: Array<Array<{ label: string; data: string }>> }): Promise<void> }; log: Log };

export class TelegramAnswerService {
  constructor(private readonly deps: Deps) {}
  async applyChoice(row: TelegramQuestionMessage, index: number, callback: { id: string; text?: string }) {
    const request = await this.deps.requests.findById(row.requestId);
    const question = (request?.payload as QuestionPayload | undefined)?.questions.find((item) => (item.id ?? item.question) === row.questionKey);
    const option = question?.options[index];
    if (!request || request.status !== "pending") throw new TaskError(request?.status === "answered" ? "request_answered" : "request_closed");
    if (!question || !option) throw new TaskError("answer_invalid");
    if (question.secret) throw new TaskError("telegram_secret_answer");
    const draft = question.multiSelect && row.draft.lastCallbackId === callback.id ? row.draft : { ...toggleTelegramAnswer(row, option.label, question.multiSelect), ...(question.multiSelect ? { confirmed: false, lastCallbackId: callback.id } : {}) };
    await this.deps.messages.updateDraft(row.id, draft);
    if (question.multiSelect && callback.text) {
      const built = buildTelegramQuestion({ messageRowId: row.id, question, draft, messageText: callback.text });
      await telegramReply(() => this.deps.client.editMessageText({ chatId: row.chatId, messageId: row.messageId, text: built.text.plain, buttons: built.buttons }), this.deps.log);
    }
    if (!question.multiSelect) await this.submitIfComplete(row.requestId, row.userId);
    return question.multiSelect ? "Escolhas salvas. Toque em Confirmar quando terminar." : "Resposta recebida";
  }
  async confirm(row: TelegramQuestionMessage) {
    const question = await this.questionFor(row);
    if (question.secret) throw new TaskError("telegram_secret_answer");
    if (!row.draft.labels.length) return "Escolha ao menos uma opção antes de confirmar.";
    await this.deps.messages.updateDraft(row.id, { ...row.draft, confirmed: true });
    const submitted = await this.submitIfComplete(row.requestId, row.userId);
    return submitted ? "Respostas enviadas" : "Resposta guardada. Falta responder às demais perguntas.";
  }
  async startOther(row: TelegramQuestionMessage) {
    const question = await this.questionFor(row);
    if (question.allowOther === false || question.secret) throw new TaskError(question.secret ? "telegram_secret_answer" : "answer_invalid");
    await this.deps.messages.updateDraft(row.id, { labels: [] });
    const prompt = await this.deps.client.sendMessage({ chatId: row.chatId, text: "Escreva sua resposta", forceReply: true });
    await this.deps.messages.setPromptMessageId(row.id, Number(prompt.providerId));
    return "Escreva sua resposta";
  }
  async applyOther(row: TelegramQuestionMessage, text: string) {
    const question = await this.questionFor(row);
    if (question.allowOther === false || question.secret) throw new TaskError(question.secret ? "telegram_secret_answer" : "answer_invalid");
    if (!text.trim()) throw new TaskError("telegram_answer_empty");
    if (text.length > MAX_FREE_TEXT_LENGTH) throw new TaskError("telegram_answer_too_long");
    await this.deps.messages.updateDraft(row.id, { labels: row.draft.labels, other: text });
    await this.submitIfComplete(row.requestId, row.userId);
    return "Resposta recebida";
  }
  private async questionFor(row: TelegramQuestionMessage) {
    const request = await this.deps.requests.findById(row.requestId);
    if (!request || request.status !== "pending") throw new TaskError(request?.status === "answered" ? "request_answered" : "request_closed");
    const question = (request.payload as QuestionPayload).questions.find((item) => (item.id ?? item.question) === row.questionKey);
    if (!question) throw new TaskError("answer_invalid");
    return question;
  }
  private async submitIfComplete(requestId: string, actorUserId: string) {
    const rows = await this.deps.messages.findOpenByRequest(requestId);
    if (!answerDraftComplete(rows)) return false;
    const request = await this.deps.requests.findById(requestId);
    const session = request ? await this.deps.sessions.findById(request.sessionId) : null;
    if (!request || !session || request.kind !== "question") throw new TaskError("request_closed");
    if ((request.payload as QuestionPayload).questions.some((question) => question.secret)) throw new TaskError("telegram_secret_answer");
    const answers: QuestionAnswerInput = Object.fromEntries(rows.map((row) => [row.questionKey, { labels: row.draft.labels, ...(row.draft.other ? { other: row.draft.other } : {}) }]));
    await this.deps.controller.answerQuestion({ userId: actorUserId }, { projectId: session.projectId, taskId: session.taskId, requestId, answers });
    await Promise.all(rows.map((row) => this.deps.messages.markState(row.id, "answered")));
    this.deps.log("telegram_answer_submitted", { requestId, channel: "telegram" });
    return true;
  }
}
