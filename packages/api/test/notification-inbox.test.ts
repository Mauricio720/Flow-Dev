import { afterEach, describe, expect, it } from "vitest";
import { createNotificationChannelPreferences } from "../src/application/services/notifications/notificationChannelPreferences";
import { DrizzleNotificationChannelsDao } from "../src/infra/database/dao/notifications/drizzleNotificationChannelsDao";
import { DrizzleNotificationAlertsDao } from "../src/infra/database/dao/notifications/drizzleNotificationAlertsDao";
import { createNotificationAlertPreferences } from "../src/application/services/notifications/notificationAlertPreferences";
import { DAY_MS, INBOX_NOW, inboxCaller, minutesAgo, seedInbox } from "./support/notificationInbox";
import { closeTaskFixture, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

async function inboxWorld() {
  const setup = await taskFixture();
  await seedTask(setup);
  const item = { userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id };
  return { setup, item, ana: inboxCaller(setup.database, setup.ownerId), bruno: inboxCaller(setup.database, setup.readerId) };
}

describe("notification inbox", () => {
  it("V-05a pages the last 30 days from the newest to the oldest", async () => {
    const { setup, item, ana } = await inboxWorld();
    const recent = Array.from({ length: 24 }, (_, index) => ({ ...item, createdAt: minutesAgo(index) }));
    const rows = await seedInbox(setup.database, [...recent, { ...item, createdAt: new Date(INBOX_NOW.getTime() - 31 * DAY_MS) }]);
    const first = await ana.list({});
    const second = await ana.list({ cursor: first.nextCursor! });
    expect(first.items.map((entry) => entry.id)).toEqual(rows.slice(0, 20).map((row) => row.id));
    expect(second.items.map((entry) => entry.id)).toEqual(rows.slice(20, 24).map((row) => row.id));
    expect(second.nextCursor).toBeNull();
    expect(first.items[0]).toEqual({ id: rows[0]!.id, code: "EV-02", subject: "o agente fez uma pergunta", projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", workPath: `/projects/${setup.project.id}/work/${setup.taskId}`, createdAt: INBOX_NOW, readAt: null, resolvedAt: null });
  });
  it("V-05a keeps items created at the same instant exactly once across pages", async () => {
    const { setup, item, ana } = await inboxWorld();
    const rows = await seedInbox(setup.database, Array.from({ length: 23 }, () => item));
    const first = await ana.list({});
    const second = await ana.list({ cursor: first.nextCursor! });
    const listed = [...first.items, ...second.items].map((entry) => entry.id);
    expect(listed.sort()).toEqual(rows.map((row) => row.id).sort());
  });
  it("V-05b hides and protects the items of another person", async () => {
    const { setup, item, ana, bruno } = await inboxWorld();
    const [row] = await seedInbox(setup.database, [item]);
    expect(await bruno.list({})).toEqual({ items: [], nextCursor: null });
    await expect(bruno.markRead({ id: row!.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await ana.unreadCount()).toMatchObject({ count: 1, latest: { issueNumber: 41, issueTitle: "Exportar relatório" }, alerts: { sound: true, highlight: true, appEnabled: true } });
    expect(await ana.markRead({ id: row!.id })).toEqual({ count: 1 });
    expect(await ana.markRead({ id: row!.id })).toEqual({ count: 0 });
    expect(await ana.unreadCount()).toMatchObject({ count: 0, latest: null });
    await expect(inboxCaller(setup.database, null).unreadCount()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(ana.list({ cursor: "not-a-cursor" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
  it("V-05c marks only the caller items as read", async () => {
    const { setup, item, ana, bruno } = await inboxWorld();
    const other = { ...item, userId: setup.readerId };
    await seedInbox(setup.database, [item, item, item, other, other]);
    expect(await ana.markAllRead()).toEqual({ count: 3 });
    expect(await ana.unreadCount()).toMatchObject({ count: 0, latest: null });
    expect(await bruno.unreadCount()).toMatchObject({ count: 2 });
  });
  it("V-05h keeps unread items after the app column is turned off", async () => {
    const { setup, item, ana } = await inboxWorld();
    await seedInbox(setup.database, [item, item]);
    await createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database) }).updateChannel(setup.ownerId, { channel: "app", enabled: false });
    expect(await ana.unreadCount()).toMatchObject({ count: 2 });
    expect((await ana.list({})).items).toHaveLength(2);
  });

  it("V-05e returns Ana's latest unread work, preferences and App state without leaking Bia's newer item", async () => {
    const { setup, item, ana } = await inboxWorld();
    const latestAt = minutesAgo(1);
    await seedInbox(setup.database, [
      { ...item, createdAt: minutesAgo(2) },
      { ...item, createdAt: latestAt },
      { ...item, userId: setup.readerId, createdAt: INBOX_NOW },
    ]);
    await createNotificationAlertPreferences({ alerts: new DrizzleNotificationAlertsDao(setup.database), clock: () => INBOX_NOW }).update(setup.ownerId, { sound: false });
    await createNotificationChannelPreferences({ channels: new DrizzleNotificationChannelsDao(setup.database), clock: () => INBOX_NOW }).updateChannel(setup.ownerId, { channel: "app", enabled: false });
    expect(await ana.unreadCount()).toEqual({ count: 2, latest: { id: expect.any(String), createdAt: latestAt, issueNumber: 41, issueTitle: "Exportar relatório", subject: "o agente fez uma pergunta", workPath: `/projects/${setup.project.id}/work/${setup.taskId}` }, alerts: { sound: false, highlight: true, appEnabled: false } });
  });
});
