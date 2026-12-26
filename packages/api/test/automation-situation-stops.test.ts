import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ENDED_BY_PERSON_NOTE, INTERRUPTED_BY_PERSON_NOTE } from "../src/application/services/terminal/sessionNotes";
import { DrizzleAutomationSituationDao } from "../src/infra/database/dao/automation/drizzleAutomationSituationDao";
import { taskPlanningDecisions, taskPublications, taskReviewCycles, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { publishedTask, seedReview } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { sessionValues } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

const AT = new Date("2026-01-01T02:00:00Z");
const LATER = new Date("2026-01-01T03:00:00Z");
const agents = { reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "claude", executorModel: "opus", executorEffort: "max" };

async function failedReview() {
  const setup = await publishedTask();
  await seedReview(setup);
  const [decision] = await setup.database.select().from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, setup.taskId));
  const session = async (overrides: Record<string, unknown> = {}) => (await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decision!.id, { status: "ended", ...overrides })).returning())[0]!;
  const [reviewer, executor] = [await session(), await session()];
  const base = { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), tasksFolder: "docs/specs/issue", partial: false, state: "failed", reviewSessionId: reviewer.id, executeSessionId: executor.id, ...agents };
  const [cycle] = await setup.database.insert(taskReviewCycles).values(base).returning();
  const note = (sessionId: string, content: string, role = "system", at = AT) => setup.database.insert(taskTerminalMessages).values({ sessionId, role, content, occurredAt: at });
  const read = () => new DrizzleAutomationSituationDao(setup.database).read({ taskId: setup.taskId, projectId: setup.project.id });
  const stopped = async () => (await read()).review!.endedByOperator;
  const change = (values: Partial<typeof taskReviewCycles.$inferInsert>) => setup.database.update(taskReviewCycles).set(values).where(eq(taskReviewCycles.id, cycle!.id));
  return { setup, reviewer, executor, note, read, stopped, change };
}

describe("who stopped the session of a stage", () => {
  it("counts only the session of the current step", async () => {
    const world = await failedReview();
    expect(await world.stopped()).toBe(false);
    await world.note(world.executor.id, ENDED_BY_PERSON_NOTE);
    expect(await world.stopped()).toBe(false);
    await world.change({ stepRole: "execute" });
    expect(await world.stopped()).toBe(true);
    await world.change({ state: "reviewing" });
    expect(await world.stopped()).toBe(false);
  });

  it("ignores an interruption the operator already answered and the same text written by the agent", async () => {
    const world = await failedReview();
    await world.note(world.reviewer.id, ENDED_BY_PERSON_NOTE, "assistant");
    expect(await world.stopped()).toBe(false);
    await world.note(world.reviewer.id, INTERRUPTED_BY_PERSON_NOTE);
    expect(await world.stopped()).toBe(true);
    await world.note(world.reviewer.id, "pode seguir", "user", LATER);
    expect(await world.stopped()).toBe(false);
  });

  it("counts an interruption still waiting to be delivered to the session", async () => {
    const world = await failedReview();
    await world.setup.database.update(taskTerminalSessions).set({ status: "waiting", interruptRequestedAt: AT }).where(eq(taskTerminalSessions.id, world.reviewer.id));
    expect(await world.stopped()).toBe(true);
  });

  it("marks a blocked publication only when the operator stopped its session", async () => {
    const world = await failedReview();
    const { setup } = world;
    const values = { taskId: setup.taskId, projectId: setup.project.id, hostId: "host-test", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "blocked", sessionId: world.executor.id };
    await setup.database.insert(taskPublications).values(values);
    expect((await world.read()).publication).toMatchObject({ endedByOperator: false });
    await world.note(world.executor.id, ENDED_BY_PERSON_NOTE);
    expect((await world.read()).publication).toMatchObject({ endedByOperator: true });
    await setup.database.update(taskPublications).set({ state: "opened", prUrl: "https://github.com/acme/private/pull/41" });
    expect((await world.read()).publication).toMatchObject({ endedByOperator: false });
  });
});
