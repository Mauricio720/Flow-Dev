import { notificationDeliveries, userNotificationSettings } from "../../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleIssueClaimDao } from "../../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { createNotificationDispatcher } from "../../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../../src/application/services/notifications/notificationRelevance";
import { DrizzleNotificationRelevanceDao } from "../../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { InMemoryEmailSender } from "./inMemoryEmailSender";
import { TEST_TOKEN_SECRET } from "./notificationTokenSecret";
import { publishedTask } from "../planning-support";

export const now = new Date("2026-11-30T12:00:00.000Z");

export async function setupDispatch(operatorChanged = false, clock: () => Date = () => now) {
  const setup = await publishedTask();
  await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, email: "ana@example.com", emailConfirmedAt: now, unsubscribeTokenHash: "hash-token" });
  const sender = new InMemoryEmailSender();
  const log: Array<{ event: string; fields: Record<string, string | null> }> = [];
  const claims = new DrizzleIssueClaimDao(setup.database);
  const currentClaim = claims.claimByTask.bind(claims);
  if (operatorChanged) claims.claimByTask = async (projectId, taskId) => { const claim = await currentClaim(projectId, taskId); return claim ? { ...claim, operatorUserId: setup.readerId } : null; };
  const dispatcher = createNotificationDispatcher({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), settings: new DrizzleNotificationSettingsDao(setup.database), claims, relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender, clock, log: (event, fields) => log.push({ event, fields }), configured: true, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
  return { ...setup, sender, log, claims, dispatcher, resetClaim: () => { claims.claimByTask = currentClaim; } };
}
export async function insertEvent(setup: Awaited<ReturnType<typeof setupDispatch>>, id: string, dueAt: Date, createdAt?: Date) {
  await setup.database.insert(notificationDeliveries).values({ id, userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: `dispatch:${id}`, content: { projectName: "Projeto", issueNumber: 41, issueTitle: "Exportar" }, refs: {}, dueAt, nextAttemptAt: dueAt, ...(createdAt ? { createdAt } : {}) });
}
