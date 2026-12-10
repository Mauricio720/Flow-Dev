import { createNotificationDispatcher } from "../../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../../src/application/services/notifications/notificationRelevance";
import { createNotificationChannelPreferences } from "../../src/application/services/notifications/notificationChannelPreferences";
import { notificationDeliveries, taskPlanningDecisions, taskTerminalRequests, taskTerminalSessions, userNotificationChannels, userTelegramLinks } from "../../src/infra/database/schema";
import { DrizzleIssueClaimDao } from "../../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationChannelsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationDeliveryDao } from "../../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationRelevanceDao } from "../../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleNotificationSettingsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleTelegramLinksDao } from "../../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { DrizzleTelegramQuestionMessagesDao } from "../../src/infra/database/dao/notifications/drizzleTelegramQuestionMessagesDao";
import { TelegramBotClient } from "../../src/infra/notifications/telegramBotClient";
import { TelegramSender } from "../../src/infra/notifications/telegramSender";
import { publishedTask, seedReview } from "../planning-support";
import { InMemoryEmailSender } from "./inMemoryEmailSender";
import { TEST_TOKEN_SECRET } from "./notificationTokenSecret";

export const NOW = new Date("2026-11-30T12:00:00Z");
export const QUESTIONS = [{ id: "format", question: "Qual formato?", header: "Formato", options: [{ label: "CSV", description: "Planilha" }, { label: "XLSX", description: "Pasta" }], multiSelect: false }, { id: "scope", question: "Qual escopo?", header: "Escopo", options: [{ label: "Atual", description: "" }, { label: "Completo", description: "" }], multiSelect: false }];

export async function setupTelegram(detail: { kind: "text"; text: string } | { kind: "question"; requestId: string; questions: Array<(typeof QUESTIONS)[number] & { secret?: boolean }> }) {
  const setup = await publishedTask();
  await seedReview(setup);
  const [decision] = await setup.database.select().from(taskPlanningDecisions);
  const [session] = await setup.database.insert(taskTerminalSessions).values({ taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/work", dirty: false, status: "asking" }).returning();
  const requestId = detail.kind === "question" ? detail.requestId : crypto.randomUUID();
  const [request] = await setup.database.insert(taskTerminalRequests).values({ id: requestId, sessionId: session!.id, kind: detail.kind === "question" ? "question" : "permission", toolUseId: "request", payload: detail.kind === "question" ? { questions: detail.questions } : {} }).returning();
  const channelRecords = new DrizzleNotificationChannelsDao(setup.database);
  await setup.database.insert(userNotificationChannels).values({ userId: setup.ownerId, channel: "telegram", enabled: true, waitingEnabled: true, completedEnabled: true, failuresEnabled: true });
  await setup.database.insert(userTelegramLinks).values({ userId: setup.ownerId, chatId: 42, displayName: "@ana" });
  const deliveries = new DrizzleNotificationDeliveryDao(setup.database);
  const email = new InMemoryEmailSender();
  const messages = new DrizzleTelegramQuestionMessagesDao(setup.database);
  const logs: Array<{ event: string; fields: Record<string, string | null> }> = [];
  const dispatcher = (fakeUrl: string, clock: () => Date = () => NOW) => createNotificationDispatcher({ deliveries, settings: new DrizzleNotificationSettingsDao(setup.database), claims: new DrizzleIssueClaimDao(setup.database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender: email, channelSenders: { telegram: new TelegramSender(new TelegramBotClient({ token: "test-token", username: "flow_bot", apiUrl: fakeUrl }), messages) }, channels: createNotificationChannelPreferences({ channels: channelRecords }), channelRecords, telegramLinks: new DrizzleTelegramLinksDao(setup.database), channelConfigured: { email: true, telegram: true }, clock, log: (event, fields) => logs.push({ event, fields }), configured: true, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
  await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, channel: "telegram", kind: "EV-02", occurrenceKey: `telegram:${crypto.randomUUID()}`, refs: { sessionId: session!.id, requestId }, content: { projectName: "Projeto", issueNumber: 41, issueTitle: "Exportar", detail }, dueAt: NOW, nextAttemptAt: NOW });
  return { ...setup, dispatcher, request, messages, logs };
}
