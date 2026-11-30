import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { notificationDeliveries, userNotificationSettings } from "../src/infra/database/schema";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzleNotificationSettingsDao } from "../src/infra/database/dao/notifications/drizzleNotificationSettingsDao";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { createNotificationDispatcher } from "../src/application/services/notifications/notificationDispatcher";
import { createNotificationRelevance } from "../src/application/services/notifications/notificationRelevance";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { TEST_TOKEN_SECRET } from "./support/notificationTokenSecret";
import { insertEvent, now, setupDispatch } from "./support/notificationDispatchSetup";
import { closeTaskFixture } from "./task-api-support";

describe("notification dispatcher", () => {
  it("waits until due and marks a delivered event sent", async () => {
    const setup = await setupDispatch();
    try {
      const dueAt = new Date(now.getTime() + 120_000);
      await insertEvent(setup, crypto.randomUUID(), dueAt);
      expect(await setup.dispatcher.tick()).toBe(0);
      expect(setup.sender.sent).toEqual([]);
      const dispatcher = createNotificationDispatcher({ deliveries: new DrizzleNotificationDeliveryDao(setup.database), settings: new DrizzleNotificationSettingsDao(setup.database), claims: new DrizzleIssueClaimDao(setup.database), relevance: createNotificationRelevance(new DrizzleNotificationRelevanceDao(setup.database)), sender: setup.sender, clock: () => dueAt, log: (event, fields) => setup.log.push({ event, fields }), configured: true, tokenSecret: TEST_TOKEN_SECRET, baseUrl: "https://flow.example" });
      expect(await dispatcher.tick()).toBe(1);
      expect(setup.sender.sent[0]).toMatchObject({ to: "ana@example.com", subject: "Flow Dev · #41 Exportar: o pull request foi aberto", idempotencyKey: expect.any(String) });
      const [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "sent", providerId: "email-1", sentAt: dueAt });
      expect(setup.log[0]).toMatchObject({ event: "notification_sent", fields: { deliveryId: row.id, kind: "EV-11", taskId: setup.taskId } });
      expect(JSON.stringify(setup.log)).not.toContain("ana@example.com");
    } finally { await closeTaskFixture(); }
  });
  it("discards events when a group or all notifications are disabled", async () => {
    const setup = await setupDispatch();
    try {
      await insertEvent(setup, crypto.randomUUID(), now);
      await setup.database.update(userNotificationSettings).set({ completedEnabled: false }).where(eq(userNotificationSettings.userId, setup.ownerId));
      await setup.dispatcher.tick();
      let [row] = await setup.database.select().from(notificationDeliveries);
      expect(row).toMatchObject({ state: "discarded", discardReason: "group_off" });
      await insertEvent(setup, crypto.randomUUID(), now);
      await setup.database.update(userNotificationSettings).set({ enabled: false, completedEnabled: true }).where(eq(userNotificationSettings.userId, setup.ownerId));
      await setup.dispatcher.tick();
      const rows = await setup.database.select().from(notificationDeliveries);
      row = rows.find((delivery) => delivery.state === "discarded" && delivery.discardReason === "disabled")!;
      expect(rows).toHaveLength(2);
      expect(row.discardReason).toBe("disabled");
      expect(setup.sender.sent).toEqual([]);
    } finally { await closeTaskFixture(); }
  });
  it("discards an event without a confirmed address and sends to the current confirmed address", async () => {
    const setup = await setupDispatch();
    try {
      await insertEvent(setup, crypto.randomUUID(), now);
      await setup.database.update(userNotificationSettings).set({ email: null, emailConfirmedAt: null }).where(eq(userNotificationSettings.userId, setup.ownerId));
      await setup.dispatcher.tick();
      const [discarded] = await setup.database.select().from(notificationDeliveries);
      expect(discarded).toMatchObject({ state: "discarded", discardReason: "no_address" });
      await setup.database.update(userNotificationSettings).set({ email: "new@example.com", emailConfirmedAt: now }).where(eq(userNotificationSettings.userId, setup.ownerId));
      await insertEvent(setup, crypto.randomUUID(), now);
      expect(await setup.dispatcher.tick()).toBe(1);
      expect(setup.sender.sent[0]?.to).toBe("new@example.com");
    } finally { await closeTaskFixture(); }
  });
  it("discards changed operators and resolved events", async () => {
    const setup = await setupDispatch(true);
    try {
      await insertEvent(setup, crypto.randomUUID(), now);
      await setup.dispatcher.tick();
      let rows = await setup.database.select().from(notificationDeliveries);
      expect(rows[0]).toMatchObject({ state: "discarded", discardReason: "operator_changed" });
      setup.resetClaim();
      const resolvedId = crypto.randomUUID();
      await setup.database.insert(notificationDeliveries).values({ id: resolvedId, userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id, kind: "EV-01", occurrenceKey: `dispatch:${resolvedId}`, refs: {}, content: { projectName: "Projeto", issueNumber: 41, issueTitle: "Exportar" }, dueAt: now, nextAttemptAt: now });
      await setup.dispatcher.tick();
      rows = await setup.database.select().from(notificationDeliveries);
      expect(rows.find((row) => row.id === resolvedId)).toMatchObject({ state: "discarded", discardReason: "resolved" });
    } finally { await closeTaskFixture(); }
  });
});
