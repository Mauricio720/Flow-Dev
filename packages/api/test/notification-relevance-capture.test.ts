import { describe, expect, it } from "vitest";
import { taskMessages, taskPlanningDecisions, taskSessionPlanRuns, taskSessionPlans, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

const MINUTE_MS = 60_000;

async function captureWorld() {
  const setup = await publishedTask();
  await seedReview(setup);
  const [decision] = await setup.database.select().from(taskPlanningDecisions).limit(1);
  const createdAt = new Date(Date.now() - MINUTE_MS);
  const session = (purpose: string, openedAt: Date) => ({ id: crypto.randomUUID(), taskId: setup.taskId, projectId: setup.project.id, userId: setup.ownerId, planningDecisionId: decision!.id, route: "tech_spec", requestKey: crypto.randomUUID(), checkoutPath: "/tmp/task", dirty: false, status: "asking", purpose, openedAt });
  const captured = session("route", new Date(createdAt.getTime() - MINUTE_MS));
  const other = session("route", new Date(createdAt.getTime() - MINUTE_MS));
  await setup.database.insert(taskTerminalSessions).values([captured, other]);
  const delivery = (kind: string) => ({ kind, taskId: setup.taskId, createdAt, refs: { sessionId: captured.id } } as never);
  return { setup, captured, other, createdAt, session, delivery, dao: new DrizzleNotificationRelevanceDao(setup.database), messages: new DrizzleSessionMessageDao(setup.database) };
}
const say = (world: Awaited<ReturnType<typeof captureWorld>>, sessionId: string) => world.messages.insertUserMessage({ sessionId, content: "Pode revisar?", requestKey: crypto.randomUUID() });

describe("notification relevance for captured turns", () => {
  it.each(["EV-06", "EV-07", "EV-09"])("%s is cancelled by an operator message in the same session only", async (kind) => {
    const world = await captureWorld();
    try {
      expect(await world.dao.isStillRelevant(world.delivery(kind))).toBe(true);
      await say(world, world.other.id);
      await world.setup.database.insert(taskMessages).values({ taskId: world.setup.taskId, sequence: 1, role: "user", kind: "intent", content: "legado", createdAt: new Date() });
      expect(await world.dao.isStillRelevant(world.delivery(kind))).toBe(true);
      await say(world, world.captured.id);
      expect(await world.dao.isStillRelevant(world.delivery(kind))).toBe(false);
    } finally { await closeTaskFixture(); }
  });
  it("ignores operator messages that came before the event", async () => {
    const world = await captureWorld();
    try {
      await world.setup.database.insert(taskTerminalMessages).values({ sessionId: world.captured.id, role: "user", content: "antes", occurredAt: new Date(world.createdAt.getTime() - MINUTE_MS) });
      expect(await world.dao.isStillRelevant(world.delivery("EV-06"))).toBe(true);
    } finally { await closeTaskFixture(); }
  });
  it("cancels the spec notice when a task generation session opens afterwards", async () => {
    const world = await captureWorld();
    try {
      await world.setup.database.insert(taskTerminalSessions).values(world.session("generate_tasks", new Date(world.createdAt.getTime() - 1)));
      expect(await world.dao.isStillRelevant(world.delivery("EV-06"))).toBe(true);
      await world.setup.database.insert(taskTerminalSessions).values(world.session("generate_tasks", new Date(world.createdAt.getTime() + 1)));
      expect(await world.dao.isStillRelevant(world.delivery("EV-06"))).toBe(false);
      expect(await world.dao.isStillRelevant(world.delivery("EV-07"))).toBe(true);
    } finally { await closeTaskFixture(); }
  });
  it("cancels the tasks notice when a plan run starts afterwards", async () => {
    const world = await captureWorld();
    try {
      const planId = crypto.randomUUID();
      await world.setup.database.insert(taskSessionPlans).values({ id: planId, taskId: world.setup.taskId, tasksFolder: "docs/tasks", manifestVersion: 1, updatedBy: world.setup.ownerId });
      await world.setup.database.insert(taskSessionPlanRuns).values({ planId, hostId: "host", startedBy: world.setup.ownerId, state: "running", requestKey: crypto.randomUUID(), createdAt: new Date(world.createdAt.getTime() + 1) });
      expect(await world.dao.isStillRelevant(world.delivery("EV-07"))).toBe(false);
      expect(await world.dao.isStillRelevant(world.delivery("EV-06"))).toBe(true);
    } finally { await closeTaskFixture(); }
  });
});
