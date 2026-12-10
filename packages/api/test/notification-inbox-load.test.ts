import { drizzle } from "drizzle-orm/postgres-js";
import { afterEach, describe, expect, it } from "vitest";
import type { Database } from "../src/infra/database/client";
import { DrizzleNotificationInboxDao } from "../src/infra/database/dao/notifications/drizzleNotificationInboxDao";
import { INBOX_NOW, inboxCaller, minutesAgo, seedInbox } from "./support/notificationInbox";
import { closeTaskFixture, seedTask, taskFixture } from "./task-api-support";

const TOTAL_ITEMS = 1_000;
const UNREAD_ITEMS = 40;
const MEASUREMENTS = 20;
const P95_BUDGET_MS = 200;

afterEach(closeTaskFixture);

describe("notification inbox load", () => {
  it("V-05f counts unread items of a thousand through the partial index within 200 ms p95", async () => {
    const setup = await taskFixture();
    await seedTask(setup);
    const item = { userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id };
    await seedInbox(setup.database, Array.from({ length: TOTAL_ITEMS }, (_, index) => ({ ...item, createdAt: minutesAgo(index), readAt: index < UNREAD_ITEMS ? null : INBOX_NOW })));
    await setup.client`analyze notification_inbox`;
    const queries: Array<{ text: string; params: unknown[] }> = [];
    const logged = drizzle(setup.client, { logger: { logQuery: (text, params) => queries.push({ text, params }) } }) as unknown as Database;
    await new DrizzleNotificationInboxDao(logged).countUnread(setup.ownerId, minutesAgo(TOTAL_ITEMS));
    const plan = await setup.client.unsafe(`explain ${queries[0]!.text}`, queries[0]!.params as string[]);
    expect(JSON.stringify(plan)).toContain("notification_inbox_unread_idx");
    const caller = inboxCaller(setup.database, setup.ownerId);
    const durations: number[] = [];
    for (let index = 0; index < MEASUREMENTS; index += 1) {
      const startedAt = performance.now();
      expect(await caller.unreadCount()).toMatchObject({ count: UNREAD_ITEMS, latest: { issueNumber: 41, subject: "o agente fez uma pergunta" }, alerts: { sound: true, highlight: true, appEnabled: true } });
      durations.push(performance.now() - startedAt);
    }
    expect(durations.sort((first, second) => first - second)[Math.ceil(MEASUREMENTS * 0.95) - 1]).toBeLessThan(P95_BUDGET_MS);
  });
});
