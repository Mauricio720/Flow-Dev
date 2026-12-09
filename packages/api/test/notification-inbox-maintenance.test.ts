import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { withInboxMaintenance } from "../src/cli/notificationsWorker";
import { createInboxMaintenance } from "../src/infra/notificationInboxComposition";
import { notificationInbox, taskPlanningDecisions, taskTerminalSessions } from "../src/infra/database/schema";
import { publishedTask, seedReview, type PlanningSetup } from "./planning-support";
import { DAY_MS, INBOX_NOW, minutesAgo, seedInbox } from "./support/notificationInbox";
import { closeTaskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

async function maintenanceWorld() {
  const setup = await publishedTask();
  await seedReview(setup);
  return { setup, item: { userId: setup.ownerId, taskId: setup.taskId, projectId: setup.project.id }, maintenance: createInboxMaintenance(setup.database) };
}

async function seedSession(setup: PlanningSetup, status: string) {
  const [decision] = await setup.database.select().from(taskPlanningDecisions);
  const [session] = await setup.database.insert(taskTerminalSessions).values({ taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/work", dirty: false, status }).returning();
  return session!;
}

const setStatus = (setup: PlanningSetup, id: string, status: string) => setup.database.update(taskTerminalSessions).set({ status }).where(eq(taskTerminalSessions.id, id));
const stored = async (setup: PlanningSetup, id: string) => (await setup.database.select().from(notificationInbox).where(eq(notificationInbox.id, id)))[0]!;
const resolvedCount = async (setup: PlanningSetup) => (await setup.database.select().from(notificationInbox)).filter((row) => row.resolvedAt).length;

describe("notification inbox maintenance", () => {
  it("V-05d resolves and reads an answered question", async () => {
    const { setup, item, maintenance } = await maintenanceWorld();
    const session = await seedSession(setup, "asking");
    const [row] = await seedInbox(setup.database, [{ ...item, refs: { sessionId: session.id } }]);
    await maintenance.runOnce(INBOX_NOW);
    expect(await stored(setup, row!.id)).toMatchObject({ resolvedAt: null, readAt: null });
    await setStatus(setup, session.id, "running");
    await maintenance.runOnce(INBOX_NOW);
    expect(await stored(setup, row!.id)).toMatchObject({ resolvedAt: INBOX_NOW, readAt: INBOX_NOW });
  });
  it("V-05d resolves a continued interruption and leaves the failure unread", async () => {
    const { setup, item, maintenance } = await maintenanceWorld();
    const session = await seedSession(setup, "interrupted");
    const [row] = await seedInbox(setup.database, [{ ...item, kind: "EV-21", refs: { sessionId: session.id } }]);
    await maintenance.runOnce(INBOX_NOW);
    expect(await stored(setup, row!.id)).toMatchObject({ resolvedAt: null, readAt: null });
    await setStatus(setup, session.id, "running");
    await maintenance.runOnce(INBOX_NOW);
    expect(await stored(setup, row!.id)).toMatchObject({ resolvedAt: INBOX_NOW, readAt: null });
  });
  it("V-05d checks at most 100 items per run and reaches the ones behind pending items", async () => {
    const { setup, item, maintenance } = await maintenanceWorld();
    const asking = await seedSession(setup, "asking");
    const pending = Array.from({ length: 100 }, (_, index) => ({ ...item, createdAt: minutesAgo(500 - index), refs: { sessionId: asking.id } }));
    const settled = Array.from({ length: 101 }, (_, index) => ({ ...item, createdAt: minutesAgo(200 - index), refs: { sessionId: crypto.randomUUID() } }));
    await seedInbox(setup.database, [...pending, ...settled]);
    await maintenance.runOnce(INBOX_NOW);
    expect(await resolvedCount(setup)).toBe(0);
    await maintenance.runOnce(INBOX_NOW);
    expect(await resolvedCount(setup)).toBe(100);
    await maintenance.runOnce(INBOX_NOW);
    expect(await resolvedCount(setup)).toBe(101);
  });
  it("V-05e deletes only items older than 30 days, 500 per run", async () => {
    const { setup, item, maintenance } = await maintenanceWorld();
    const aged = (days: number) => ({ ...item, kind: "EV-06", createdAt: new Date(INBOX_NOW.getTime() - days * DAY_MS) });
    const [recent] = await seedInbox(setup.database, [aged(29), ...Array.from({ length: 600 }, () => aged(31))]);
    await maintenance.runOnce(INBOX_NOW);
    expect(await setup.database.select().from(notificationInbox)).toHaveLength(101);
    await maintenance.runOnce(INBOX_NOW);
    expect((await setup.database.select().from(notificationInbox)).map((row) => row.id)).toEqual([recent!.id]);
  });
  it("runs the maintenance on every worker tick and keeps sending when it fails", async () => {
    const entries: Array<Record<string, string>> = [];
    const runs: Date[] = [];
    const worker = withInboxMaintenance({ tick: async () => 3 }, { runOnce: async (now) => { runs.push(now); throw new TypeError("boom"); } }, (entry) => entries.push(entry));
    expect(await worker.tick()).toBe(3);
    expect(runs).toHaveLength(1);
    expect(entries).toEqual([{ event: "notification_inbox_maintenance_failed", errorName: "TypeError" }]);
  });
});
