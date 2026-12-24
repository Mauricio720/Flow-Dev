import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { WorkTimeController } from "../src/controllers/workTimeController";
import { createWorkTimeService } from "../src/infra/workTimeComposition";
import { DrizzleTaskPlanningWorkerDao } from "../src/infra/database/dao/tasks/drizzleTaskPlanningWorkerDao";
import { taskOperations, taskPublications, taskTerminalEvents, tasks } from "../src/infra/database/schema";
import { createTasksRouter } from "../src/routers/tasks";
import { operatorAuthorization } from "./operator-support";
import { INPUT_HASH } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { executionWorld, seedSession } from "./terminal-execution-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const MINUTE = 60_000;
const at = (minute: number) => new Date(Date.UTC(2026, 11, 23, 9, minute));
const NOW = at(300);
const STRANGER_ID = "00000000-0000-4000-8000-00000000dead";

async function timeWorld() {
  const world = await executionWorld();
  const { setup } = world;
  const controller = new WorkTimeController({ service: createWorkTimeService(setup.database, () => NOW), authorization: operatorAuthorization(setup.database, setup.repositoryAccess, setup.world) });
  const read = (userId = setup.ownerId) => createTasksRouter(undefined, undefined, { workTime: controller }).createCaller({ principal: { userId, sessionId: setup.sessionId }, requestId: "work-time" }).publication.time({ projectId: setup.project.id, taskId: setup.taskId });
  const turn = async (overrides: Record<string, unknown>, from: number, to: number) => {
    const session = await seedSession(world, { status: "ended", runtime: "flow_dev", ...overrides });
    await setup.database.insert(taskTerminalEvents).values([{ sessionId: session.id, kind: "prompt", summary: "", occurredAt: at(from) }, { sessionId: session.id, kind: "waiting", summary: "", occurredAt: at(to) }]);
  };
  const planned = (patch: Partial<typeof taskOperations.$inferInsert>) => setup.database.update(taskOperations).set(patch).where(eq(taskOperations.kind, "plan"));
  const publish = () => setup.database.insert(taskPublications).values({ taskId: setup.taskId, projectId: setup.project.id, hostId: "h", startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/private/pull/1" });
  return { world, setup, read, turn, planned, publish };
}

describe("tasks.publication.time", () => {
  it("returns the total and only the stages that ran, in order, for sessions of both agents", async () => {
    const { read, turn, planned } = await timeWorld();
    await planned({ attempts: 1, createdAt: at(0), nextRunAt: at(0), updatedAt: at(1) });
    await turn({ purpose: "review", agent: "codex" }, 100, 120);
    await turn({ purpose: "plan_item" }, 40, 70);
    await turn({ purpose: "plan_item" }, 50, 60);
    await turn({ purpose: "route", route: "prd" }, 5, 25);
    expect(await read()).toEqual({ stages: [{ stage: "planning", ms: MINUTE }, { stage: "spec", ms: 20 * MINUTE }, { stage: "tasks", ms: 40 * MINUTE }, { stage: "review", ms: 20 * MINUTE }], totalMs: 81 * MINUTE, partial: true });
  });

  it("is no longer partial with an open pull request and nobody working, and is again while a session runs", async () => {
    const { world, setup, read, turn, publish } = await timeWorld();
    await turn({ purpose: "publish" }, 0, 10);
    await publish();
    expect((await read()).partial).toBe(false);
    const running = await seedSession(world, { status: "running", runtime: "flow_dev", purpose: "qa" });
    await setup.database.insert(taskTerminalEvents).values({ sessionId: running.id, kind: "prompt", summary: "", occurredAt: at(290) });
    expect(await read()).toMatchObject({ stages: [{ stage: "qa", ms: 10 * MINUTE }, { stage: "publication", ms: 10 * MINUTE }], partial: true });
  });

  it("leaves out the planning queue and adds another analysis", async () => {
    const { setup, read, planned } = await timeWorld();
    await planned({ attempts: 1, createdAt: at(0), dispatchStartedAt: at(30), updatedAt: at(32) });
    const [first] = await setup.database.select().from(taskOperations).where(eq(taskOperations.kind, "plan"));
    await setup.database.insert(taskOperations).values({ ...first!, id: crypto.randomUUID(), inputHash: INPUT_HASH, dispatchStartedAt: at(60), updatedAt: at(63) });
    expect((await read()).stages).toEqual([{ stage: "planning", ms: 5 * MINUTE }]);
  });

  it("records when the planning worker takes the analysis from the queue", async () => {
    const { setup, planned } = await timeWorld();
    await planned({ state: "queued", createdAt: at(298), nextRunAt: at(298) });
    const [operation] = await setup.database.select().from(taskOperations).where(eq(taskOperations.kind, "plan"));
    await setup.database.update(tasks).set({ planningStatus: "in_progress", planningOperationId: operation!.id, activeOperationId: operation!.id }).where(eq(tasks.id, setup.taskId));
    await new DrizzleTaskPlanningWorkerDao(setup.database, () => NOW).claim("w1");
    const [claimed] = await setup.database.select().from(taskOperations).where(eq(taskOperations.kind, "plan"));
    expect(claimed!.dispatchStartedAt).toEqual(NOW);
  });

  it("has no stage when nothing was recorded", async () => {
    const { read, planned } = await timeWorld();
    await planned({ attempts: 0 });
    expect(await read()).toEqual({ stages: [], totalMs: 0, partial: true });
  });

  it("answers a reader of the work and refuses a person without access to the project", async () => {
    const { setup, read, turn } = await timeWorld();
    await turn({ purpose: "qa" }, 0, 10);
    await setup.authorize(setup.readerId);
    expect((await read(setup.readerId)).totalMs).toBe(10 * MINUTE);
    await expect(read(STRANGER_ID)).rejects.toMatchObject({ code: expect.stringMatching(/FORBIDDEN|NOT_FOUND|PRECONDITION_FAILED/) });
  });
});
