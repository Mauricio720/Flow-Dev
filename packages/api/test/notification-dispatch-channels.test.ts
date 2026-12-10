import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createNotificationDispatcher } from "../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { TelegramBotClient } from "../src/infra/notifications/telegramBotClient";
import { TelegramSender } from "../src/infra/notifications/telegramSender";
import { notificationDeliveries, userNotificationChannels, userNotificationSettings, userTelegramLinks } from "../src/infra/database/schema";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleNotificationSettingsDao } from "../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleTelegramLinksDao } from "../src/infra/database/dao/notifications/drizzleTelegramLinksDao";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { logTelegramConfiguration } from "../src/cli/notificationsWorker";
import { start } from "../../../apps/web/e2e/fakeTelegram/fakeTelegramServer";
import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { InMemoryEmailSender } from "./support/inMemoryEmailSender";

const NOW = new Date("2026-11-30T12:00:00Z");
const CONTENT = { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar", pullRequestUrl: "https://github.com/acme/alpha/pull/41" };

async function fixture() {
  const setup = await publishedTask();
  await setup.database.insert(userNotificationSettings).values({ userId: setup.ownerId, email: "ana@example.com", emailConfirmedAt: NOW, unsubscribeTokenHash: "hash" });
  await setup.database.insert(userNotificationChannels).values(["email", "telegram"].map((channel) => ({ userId: setup.ownerId, channel, enabled: true, waitingEnabled: true, completedEnabled: true, failuresEnabled: true })) as never);
  const email = new InMemoryEmailSender();
  const deliveries = new DrizzleNotificationDeliveryDao(setup.database);
  const dispatcher = (apiUrl: string, configured = true) => createNotificationDispatcher({ deliveries, settings: new DrizzleNotificationSettingsDao(setup.database), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }), telegramLinks: new DrizzleTelegramLinksDao(setup.database), claims: new DrizzleIssueClaimDao(setup.database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender: email, channelSenders: { email, telegram: new TelegramSender(new TelegramBotClient({ token: "test-token", username: "flow_bot", apiUrl })) }, channelConfigured: { email: true, telegram: configured }, clock: () => NOW, log: () => {}, configured: true, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
  return { ...setup, email, dispatcher };
}

async function insert(setup: Awaited<ReturnType<typeof fixture>>, channel: "email" | "telegram", key: string) {
  await setup.database.insert(notificationDeliveries).values({ userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, channel, kind: "EV-11", occurrenceKey: key, refs: {}, content: CONTENT, dueAt: NOW, nextAttemptAt: NOW });
}

describe("notification dispatch by channel", () => {
  it("logs Telegram disabled once when the bot is not configured", () => {
    const events: Array<Record<string, string>> = [];
    logTelegramConfiguration(false, (event) => events.push(event));
    expect(events).toEqual([{ event: "telegram_disabled" }]);
  });
  it("sends Telegram notices to the linked chat with the work URL", async () => {
    const setup = await fixture();
    const fake = await start();
    try {
      await setup.database.insert(userTelegramLinks).values({ userId: setup.ownerId, chatId: 42, displayName: "@ana" });
      await insert(setup, "telegram", "telegram:notice");
      expect(await setup.dispatcher(fake.url).tick()).toBe(1);
      expect(fake.sentMessages()).toEqual([{ chat_id: "42", parse_mode: "HTML", text: expect.stringContaining("Abrir o trabalho: https://flow.example/projects/") }]);
      expect(fake.sentMessages()[0]!.text).toContain("\nAlpha\n");
      expect(fake.sentMessages()[0]!.text).toContain("Pull request: https://github.com/acme/alpha/pull/41");
      expect((await setup.database.select().from(notificationDeliveries))[0]).toMatchObject({ channel: "telegram", state: "sent", providerId: "1" });
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("applies the Telegram group preference without stopping email delivery", async () => {
    const setup = await fixture();
    const fake = await start();
    try {
      await setup.database.insert(userTelegramLinks).values({ userId: setup.ownerId, chatId: 42, displayName: "@ana" });
      await insert(setup, "email", "channels:email");
      await insert(setup, "telegram", "channels:telegram");
      await setup.database.update(userNotificationChannels).set({ completedEnabled: false }).where(and(eq(userNotificationChannels.userId, setup.ownerId), eq(userNotificationChannels.channel, "telegram")));
      expect(await setup.dispatcher(fake.url).tick()).toBe(1);
      const rows = await setup.database.select().from(notificationDeliveries);
      expect(rows.find((row) => row.channel === "email")).toMatchObject({ state: "sent" });
      expect(rows.find((row) => row.channel === "telegram")).toMatchObject({ state: "discarded", discardReason: "group_off" });
      expect(setup.email.sent).toHaveLength(1);
      expect(fake.sentMessages()).toEqual([]);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
  it("discards Telegram delivery without a link or bot configuration", async () => {
    const setup = await fixture();
    const fake = await start();
    try {
      await setup.database.delete(userNotificationChannels).where(and(eq(userNotificationChannels.userId, setup.ownerId), eq(userNotificationChannels.channel, "telegram")));
      await insert(setup, "telegram", "channels:no-link");
      await setup.dispatcher(fake.url).tick();
      let [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "discarded", discardReason: "no_address" });
      await insert(setup, "telegram", "channels:no-config");
      await setup.dispatcher(fake.url, false).tick();
      [row] = (await setup.database.select().from(notificationDeliveries)).filter((item) => item.occurrenceKey === "channels:no-config");
      expect(row).toMatchObject({ state: "discarded", discardReason: "not_configured" });
      expect(fake.sentMessages()).toEqual([]);
    } finally { await fake.stop(); await closeTaskFixture(); }
  });
});
