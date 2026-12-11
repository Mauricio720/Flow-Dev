import { createNotificationInboxService } from "../../src/application/services/notifications/inboxService";
import { NotificationInboxController } from "../../src/controllers/notificationInboxController";
import type { Database } from "../../src/infra/database/client";
import { DrizzleNotificationInboxDao } from "../../src/infra/database/dao/notifications/drizzleNotificationInboxDao";
import { DrizzleNotificationAlertsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { DrizzleNotificationChannelsDao } from "../../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { createNotificationAlertPreferences } from "../../src/application/services/notifications/notificationAlertPreferences";
import { createNotificationChannelPreferences } from "../../src/application/services/notifications/notificationChannelPreferences";
import { notificationInbox } from "../../src/infra/database/schema";
import { createNotificationsRouter } from "../../src/routers/notifications";

export const INBOX_NOW = new Date("2026-12-08T12:00:00.000Z");
const MINUTE_MS = 60_000;
export const DAY_MS = 24 * 60 * MINUTE_MS;

type SeedItem = { userId: string; taskId: string; projectId: string; kind?: string; createdAt?: Date; readAt?: Date | null; refs?: Record<string, unknown>; content?: Record<string, unknown> };

export function inboxRow(item: SeedItem) {
  return { userId: item.userId, taskId: item.taskId, projectId: item.projectId, kind: item.kind ?? "EV-02", occurrenceKey: crypto.randomUUID(), refs: item.refs ?? {}, content: item.content ?? { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório" }, createdAt: item.createdAt ?? INBOX_NOW, readAt: item.readAt ?? null };
}

export async function seedInbox(database: Database, items: SeedItem[]) {
  return database.insert(notificationInbox).values(items.map(inboxRow)).returning();
}

export const minutesAgo = (minutes: number) => new Date(INBOX_NOW.getTime() - minutes * MINUTE_MS);

export function inboxCaller(database: Database, userId: string | null) {
  const service = createNotificationInboxService({ inbox: new DrizzleNotificationInboxDao(database), alerts: createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(database), clock: () => INBOX_NOW }), channels: createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(database), clock: () => INBOX_NOW }), clock: () => INBOX_NOW });
  const router = createNotificationsRouter(undefined, new NotificationInboxController(service));
  return router.createCaller({ principal: userId ? { userId, sessionId: crypto.randomUUID() } : null, requestId: "inbox-test" }).inbox;
}
