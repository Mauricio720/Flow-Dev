import { openedFlowDevSession as openSession } from "./session-interaction-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { taskTerminalRequests } from "../src/infra/database/schema";
import { TelegramAnswerService } from "../src/application/services/notifications/telegramAnswerService";
import { createTelegramUpdateHandler } from "../src/application/services/notifications/telegramUpdateHandler";
import { createTelegramUpdateLoop } from "../src/application/services/notifications/telegramUpdateLoop";
import { DrizzleTelegramQuestionMessagesDao } from "../src/infra/database/dao/notifications/drizzleTelegramQuestionMessagesDao";
import { DrizzleTelegramLinksDao } from "../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { DrizzleTelegramPollStateDao } from "../src/infra/database/dao/notifications/drizzleTelegramPollStateDao";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { TelegramBotClient } from "../src/infra/notifications/telegramBotClient";
import { start } from "../../apps/web/e2e/fakeTelegram/fakeTelegramServer";

export { cleanupTerminalFolders };
export async function openedFlowDevSession() { return openSession(); }
export async function insertPendingRequest(world: Awaited<ReturnType<typeof openSession>>, payload: unknown) {
  const [request] = await world.setup.database.insert(taskTerminalRequests).values({ sessionId: world.sessionId, kind: "question", toolUseId: crypto.randomUUID(), payload: payload as never }).returning();
  return request!;
}

export async function answerFixture(payload: { questions: Array<{ question: string; [key: string]: unknown }> }) {
  const world = await openSession();
  const request = await insertPendingRequest(world, payload);
  const fake = await start();
  const chatId = 50801;
  const links = new DrizzleTelegramLinksDao(world.setup.database);
  await links.link({ userId: world.setup.ownerId, chatId, displayName: "Ana", linkedAt: new Date() });
  const messages = new DrizzleTelegramQuestionMessagesDao(world.setup.database);
  const rows = await Promise.all(payload.questions.map(async (question, index) => {
    const id = crypto.randomUUID();
    await messages.insert({ id, requestId: request.id, questionKey: question.question, userId: world.setup.ownerId, chatId, messageId: index + 77, draft: { labels: [] } });
    return { id, question: question.question };
  }));
  const client = new TelegramBotClient({ token: "test", username: "flow_bot", apiUrl: fake.url });
  const log: Array<{ event: string; fields?: Record<string, string | null> }> = [];
  const answers = new TelegramAnswerService({ messages, requests: new DrizzleSessionRequestDao(world.setup.database), sessions: new DrizzleTerminalSessionDao(world.setup.database), controller: { answerQuestion: (_actor, input) => world.harness.caller.session.answerQuestion(input) } as never, client, log: (event, fields) => log.push({ event, fields }) });
  const service = { consumeStart: async () => "linked" as const, unlinkChat: async () => true, findByChat: (id: number) => links.findByChat(id) };
  const handler = createTelegramUpdateHandler({ links, service, client, log: (event, fields) => log.push({ event, fields }), messages, answers });
  const loop = createTelegramUpdateLoop({ client, state: new DrizzleTelegramPollStateDao(world.setup.database), handler, log: () => {} });
  const runData = async (row: { id: string }, data: string, updateId: number) => { fake.enqueueUpdate({ update_id: updateId, callback_query: { id: `tap-${updateId}`, from: { id: chatId }, data, message: { message_id: 77, text: "Texto original da pergunta", chat: { id: chatId, type: "private" } } } }); await loop.runOnce(); };
  const runText = async (text: string, replyTo: number | undefined, updateId: number) => { fake.enqueueUpdate({ update_id: updateId, message: { message_id: 200 + updateId, text, chat: { id: chatId, type: "private" }, from: { id: chatId }, ...(replyTo ? { reply_to_message: { message_id: replyTo } } : {}) } }); await loop.runOnce(); };
  return { world, request, fake, chatId, links, messages, rows, log, loop, runChoice: async (row: { id: string; question: string }, index: number, updateId: number, fromId = chatId) => { if (fromId === chatId) return runData(row, `a:${row.id}:${index}`, updateId); fake.enqueueUpdate({ update_id: updateId, callback_query: { id: `tap-${updateId}`, from: { id: fromId }, data: `a:${row.id}:${index}`, message: { message_id: 77, text: "Texto original da pergunta", chat: { id: chatId, type: "private" } } } }); await loop.runOnce(); }, runConfirm: (row: { id: string }, updateId: number) => runData(row, `c:${row.id}`, updateId), runOther: (row: { id: string }, updateId: number) => runData(row, `o:${row.id}`, updateId), runText };
}
