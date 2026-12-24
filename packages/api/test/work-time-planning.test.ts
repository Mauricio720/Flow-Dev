import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createWorkTimeService } from "../src/infra/workTimeComposition";
import { DrizzleTaskPlanningWorkerDao } from "../src/infra/database/dao/tasks/drizzleTaskPlanningWorkerDao";
import { taskOperations, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { executionWorld } from "./terminal-execution-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const START = Date.UTC(2026, 11, 23, 9, 0);
const SECOND = 1_000;
const EIGHT_HOURS = 28_800;
const PLAN = eq(taskOperations.kind, "plan");
const at = (seconds: number) => new Date(START + seconds * SECOND);

async function planningWorld() {
  const { setup } = await executionWorld();
  let now = START;
  const clock = () => new Date(now);
  const patch = (values: Partial<typeof taskOperations.$inferInsert>) => setup.database.update(taskOperations).set(values).where(PLAN);
  await patch({ state: "queued", attempts: 0, createdAt: at(0), nextRunAt: at(0) });
  const [operation] = await setup.database.select().from(taskOperations).where(PLAN);
  await setup.database.update(tasks).set({ planningStatus: "in_progress", planningOperationId: operation!.id, activeOperationId: operation!.id }).where(eq(tasks.id, setup.taskId));
  const worker = new DrizzleTaskPlanningWorkerDao(setup.database, clock);
  const claimAt = async (seconds: number) => { now = at(seconds).getTime(); return (await worker.claim("w1"))!; };
  const secondsAt = async (seconds: number) => { now = at(seconds).getTime(); return (await createWorkTimeService(setup.database, clock).read(setup.taskId)).totalMs / SECOND; };
  const move = (seconds: number) => { now = at(seconds).getTime(); };
  return { worker, claimAt, secondsAt, move, patch };
}

describe("planning time of the same analysis", () => {
  it("CA-12 adds every attempt and keeps the time, without growing, while the next one waits", async () => {
    const { worker, claimAt, secondsAt, move } = await planningWorld();
    const first = await claimAt(10);
    move(130);
    await worker.requeue({ claim: first, reason: "provider", nextRunAt: at(135) });
    expect([await secondsAt(131), await secondsAt(134)]).toEqual([120, 120]);
    const second = await claimAt(140);
    expect(await secondsAt(150)).toBe(130);
    move(200);
    await worker.fail({ claim: second, reason: "provider" });
    expect(await secondsAt(EIGHT_HOURS)).toBe(180);
  });

  it("CA-11 stops at the last activity while the service is down and after the deadline closes the analysis", async () => {
    const { worker, claimAt, secondsAt, move } = await planningWorld();
    const claim = await claimAt(0);
    move(30);
    await worker.heartbeat(claim);
    expect(await secondsAt(EIGHT_HOURS)).toBe(30);
    expect(await claimAt(EIGHT_HOURS)).toBeNull();
    expect(await secondsAt(EIGHT_HOURS + 60)).toBe(30);
  });

  it("CA-11 CA-12 leaves out the time the service was down when another attempt takes over", async () => {
    const { worker, claimAt, secondsAt, move } = await planningWorld();
    const first = await claimAt(0);
    move(30);
    await worker.heartbeat(first);
    await claimAt(300);
    expect(await secondsAt(310)).toBe(40);
  });

  it("CA-11 leaves out the wait between attempts when the deadline closes a queued analysis", async () => {
    const { worker, claimAt, secondsAt, move } = await planningWorld();
    const first = await claimAt(0);
    move(20);
    await worker.requeue({ claim: first, reason: "provider", nextRunAt: at(25) });
    await claimAt(EIGHT_HOURS);
    expect(await secondsAt(EIGHT_HOURS)).toBe(20);
  });

  it("CA-15 reads an analysis finished before the start was recorded", async () => {
    const { secondsAt, patch } = await planningWorld();
    await patch({ state: "succeeded", attempts: 1, dispatchStartedAt: null, heartbeatAt: at(45), updatedAt: at(50) });
    expect(await secondsAt(EIGHT_HOURS)).toBe(50);
  });
});
