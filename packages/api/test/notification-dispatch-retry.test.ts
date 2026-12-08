import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { describe, expect, it } from "vitest";
import { EmailSendError } from "../src/application/notifications/emailSender";
import { createNotificationDispatcher } from "../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { notificationDeliveries, userNotificationSettings } from "../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { InMemoryEmailSender } from "./support/inMemoryEmailSender";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const startedAt = new Date("2026-11-30T12:00:00Z");

const emailFailureShownOnScreen = async (setup: Awaited<ReturnType<typeof retryFixture>>) => (await createNotificationChannelPreferences({ channels: setup.channelRecords }).readChannels(setup.ownerId)).email.lastFailureAt;

async function retryFixture() {
  const setup = await publishedTask();
  await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, email: "ana@example.com", emailConfirmedAt: startedAt, unsubscribeTokenHash: "hash" });
  await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: `retry:${crypto.randomUUID()}`, refs: {}, content: { projectName: "Projeto", issueNumber: 41, issueTitle: "Exportar" }, dueAt: startedAt, nextAttemptAt: startedAt });
  const sender = new InMemoryEmailSender();
  const deliveries = new DrizzleNotificationDeliveryDao(setup.database);
  const settings = new DrizzleNotificationSettingsDao(setup.database);
  const channelRecords = new DrizzleNotificationChannelsDao(setup.database);
  const dispatcher = (clock: () => Date) => createNotificationDispatcher({ deliveries, settings, channelRecords, claims: new DrizzleIssueClaimDao(setup.database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender, clock, log: () => {}, configured: true, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
  return { ...setup, sender, dispatcher, channelRecords };
}

describe("notification dispatch retries", () => {
  it("retries 429 after one and five minutes and fails on attempt three", async () => {
    const setup = await retryFixture();
    try {
      setup.sender.queue(...[1, 2, 3].map(() => new EmailSendError({ code: "rate_limited", transient: true })));
      await setup.dispatcher(() => startedAt).tick();
      let [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "pending", attempts: 1, lastError: "rate_limited", nextAttemptAt: new Date(startedAt.getTime() + 60_000) });
      const secondAt = new Date(startedAt.getTime() + 60_000);
      await setup.dispatcher(() => secondAt).tick();
      [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "pending", attempts: 2, nextAttemptAt: new Date(secondAt.getTime() + 300_000) });
      const thirdAt = new Date(secondAt.getTime() + 300_000);
      await setup.dispatcher(() => thirdAt).tick();
      [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "failed", attempts: 3, lastError: "rate_limited" });
      expect(await emailFailureShownOnScreen(setup)).toEqual(thirdAt);
    } finally { await closeTaskFixture(); }
  });
  it("sends on the third attempt after two rate limits without leaving a failure warning", async () => {
    const setup = await retryFixture();
    try {
      setup.sender.queue(new EmailSendError({ code: "rate_limited", transient: true }), new EmailSendError({ code: "rate_limited", transient: true }));
      await setup.dispatcher(() => startedAt).tick();
      const secondAt = new Date(startedAt.getTime() + 60_000);
      await setup.dispatcher(() => secondAt).tick();
      const thirdAt = new Date(secondAt.getTime() + 300_000);
      expect(await setup.dispatcher(() => thirdAt).tick()).toBe(1);
      const [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "sent", attempts: 2, sentAt: thirdAt, lastError: null });
      expect(setup.sender.sent).toHaveLength(3);
      expect(await emailFailureShownOnScreen(setup)).toBeNull();
    } finally { await closeTaskFixture(); }
  });
  it("fails a permanent error once and clears the warning after a later delivery", async () => {
    const setup = await retryFixture();
    try {
      setup.sender.queue(new EmailSendError({ code: "rejected", transient: false }));
      await setup.dispatcher(() => startedAt).tick();
      const [failed] = await setup.database.select().from(notificationDeliveries);
      expect(failed).toMatchObject({ state: "failed", attempts: 1, lastError: "rejected" });
      expect(await emailFailureShownOnScreen(setup)).toEqual(startedAt);
      await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-11", occurrenceKey: `retry:${crypto.randomUUID()}`, refs: {}, content: { projectName: "Projeto", issueNumber: 41, issueTitle: "Exportar" }, dueAt: startedAt, nextAttemptAt: startedAt });
      await setup.dispatcher(() => startedAt).tick();
      expect(await emailFailureShownOnScreen(setup)).toBeNull();
    } finally { await closeTaskFixture(); }
  });
});
