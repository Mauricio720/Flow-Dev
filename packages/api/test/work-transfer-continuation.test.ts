import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { HOLD, completeTask, planRunWorkerWorld, planSessions, runRow, type PlanRunWorkerWorld } from "./plan-run-step-support";
import { cycle } from "./session-worker-support";
import { caveatsRoundTwoWorld } from "./review-cycle-caveats-support";
import { cycleRow, sessionsOf } from "./review-cycle-rounds-support";
import { bringToNotebook, endAllSessions, notebookWorker, silenceMachines } from "./work-transfer-continuation-support";
import { openItemInNotebook, requestInNotebook, resumeInNotebook } from "./work-transfer-actions-support";

afterEach(async () => {
  vi.restoreAllMocks();
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

const TWO_SESSIONS = [{ taskIds: ["task_01"] }, { taskIds: ["task_02"] }];

async function startThenPause(world: PlanRunWorkerWorld) {
  await world.start();
  await world.worker.supervisor.tick();
  await world.service.pause({ taskId: world.setup.taskId, actorId: world.setup.ownerId, revision: (await runRow(world)).revision });
  await cycle(world);
}

async function expectNewNotebookSession(world: Awaited<ReturnType<typeof caveatsRoundTwoWorld>>, worktree: string) {
  const sessions = await sessionsOf(world);
  expect(sessions).toHaveLength(3);
  expect(sessions.at(-1)).toMatchObject({ hostId: NOTEBOOK, checkoutPath: worktree, purpose: "review_execute" });
  expect(await cycleRow(world)).toMatchObject({ round: 2, state: "executing", hostId: NOTEBOOK, executeSessionId: sessions.at(-1)!.id });
}

describe("continuing the stages on the new owner", () => {
  it("V-06a resumes a paused plan opening only the next session, in the folder of this machine", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld((_context, index) => index === 0 ? completeTask("01") : HOLD, TWO_SESSIONS);
    await startThenPause(world);
    await endAllSessions(world);
    const { worktree } = await bringToNotebook(world);
    await resumeInNotebook(world);
    const notebook = notebookWorker(world, HOLD);
    await notebook.tick();
    await notebook.tick();
    const sessions = await planSessions(world);
    expect(sessions.map((session) => session.planItemId)).toEqual(world.plan.items.map((item) => item.id));
    expect(sessions[1]).toMatchObject({ hostId: NOTEBOOK, checkoutPath: worktree });
  });

  it("V-06h shows the item ended by the transfer as open and opens it again on this machine", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld(() => HOLD, TWO_SESSIONS);
    await world.start();
    await cycle(world);
    await silenceMachines(world, 300);
    const { worktree } = await bringToNotebook(world, { force: true });
    expect(await planSessions(world)).toMatchObject([{ status: "ended", endReason: "machine_transfer" }]);
    expect(await runRow(world)).toMatchObject({ state: "paused", hostId: NOTEBOOK });
    await openItemInNotebook(world, world.plan.items[0]!.id);
    const sessions = await planSessions(world);
    expect(sessions.map((session) => session.planItemId)).toEqual([world.plan.items[0]!.id, world.plan.items[0]!.id]);
    expect(sessions[1]).toMatchObject({ hostId: NOTEBOOK, checkoutPath: worktree });
  });

  it("V-06b fixes the caveats of a cycle in a new session here, keeping the previous rounds", async () => {
    const world = await caveatsRoundTwoWorld();
    await endAllSessions(world);
    const { worktree } = await bringToNotebook(world);
    await requestInNotebook(world, "fix");
    await notebookWorker(world.worker, HOLD).tick();
    await expectNewNotebookSession(world, worktree);
  });

  it("V-06b retries a failed cycle in a new session here, keeping the previous rounds", async () => {
    const world = await caveatsRoundTwoWorld();
    await endAllSessions(world);
    await world.setup.database.update(taskReviewCycles).set({ state: "failed", stepRole: "execute", failure: "A sessão falhou." }).where(eq(taskReviewCycles.id, world.reviewCycle.id));
    const { worktree } = await bringToNotebook(world);
    await requestInNotebook(world, "retry");
    await notebookWorker(world.worker, HOLD).tick();
    await expectNewNotebookSession(world, worktree);
  });
});
