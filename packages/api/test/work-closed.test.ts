import { afterEach, describe, expect, it } from "vitest";
import { access } from "node:fs/promises";
import { SessionFolderService } from "../src/application/services/worktrees/sessionFolderService";
import type { WorktreeManager } from "../src/application/worktrees/worktreeManager";
import { PublicationController } from "../src/controllers/publicationController";
import { DrizzleWorktreeChoiceDao } from "../src/infra/database/dao/worktrees/drizzleWorktreeChoiceDao";
import { taskPublications, taskReviewCycles, taskTerminalSessions, taskWorktreeChoices } from "../src/infra/database/schema";
import { createTasksRouter } from "../src/routers/tasks";
import type { PlanningSetup } from "./planning-support";
import { rejection, seedStoredPlan, seedTaskSet } from "./plan-support";
import { sessionsOf, startItem } from "./plan-open-support";
import { realPublicationFixture } from "./publication-support";
import { EXECUTOR, REVIEWER, reviewCycleWorld, seedReviewTasks } from "./review-cycle-support";
import { planRunWorld, runRows, startInput } from "./plan-run-support";
import { workerWorld } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { workAuthorizationFor } from "./terminal-harness";
import { cleanupTerminalFolders } from "./terminal-support";
import { openSession, refusalOf, worktreeWorld } from "./worktree-support";
import { GitRemoteBranchReader } from "../src/infra/worktrees/gitRemoteBranchReader";
import { GitWorktreeTransferPreparer } from "../src/infra/worktrees/gitWorktreeTransferPreparer";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });
const WORK_CLOSED_MESSAGE = "O trabalho local foi encerrado";
const REMOVED_AT = new Date("2026-11-28T15:00:00Z");
const REQUEST_KEY = "40000000-0000-4000-8000-000000000001";
async function closeWork(setup: PlanningSetup) {
  await setup.database.delete(taskWorktreeChoices);
  await setup.database.insert(taskWorktreeChoices).values({ taskId: setup.taskId, mode: "worktree", chosenByUserId: setup.ownerId, removedAt: REMOVED_AT, removedBy: setup.ownerId });
}
function recordingManager() {
  const ensured: unknown[] = [];
  const manager: WorktreeManager = {
    inspect: async () => ({ kind: "missing", branchExists: false }),
    ensure: async (target) => { ensured.push(target); return { kind: "ready", path: target.path, branch: target.branch, detachedSha: null, dirty: false }; },
    removal: async () => ({ kind: "removable" }),
    remove: async () => ({ kind: "removed", branchDeleted: true }),
  };
  return { manager, ensured };
}
describe("a work whose worktree was removed", () => {
  it("V-08a SessionFolderService.resolve refuses work_closed without ensuring the worktree", async () => {
    const world = await worktreeWorld();
    await closeWork(world.setup);
    const { manager, ensured } = recordingManager();
    const folders = new SessionFolderService({ choices: new DrizzleWorktreeChoiceDao(world.setup.database), worktrees: manager, remote: new GitRemoteBranchReader(), transfer: new GitWorktreeTransferPreparer(new ExecGitCheckoutInspector()) });
    const checkout = { path: world.clone, branch: "main", detachedSha: null, dirty: false };
    await expect(folders.resolve({ taskId: world.setup.taskId, issueNumber: 41, repository: "acme/private", checkout, acceptHeadBase: false })).rejects.toMatchObject({ reason: "work_closed" });
    expect(ensured).toEqual([]);
  });

  it("V-08b refuses a route session through the terminal controller and records no session", async () => {
    const world = await worktreeWorld();
    await closeWork(world.setup);
    const error = await refusalOf(openSession(world));
    expect(error).toMatchObject({ code: "PRECONDITION_FAILED", message: WORK_CLOSED_MESSAGE });
    expect(error.cause?.reason).toBe("work_closed");
    expect(await world.setup.database.select().from(taskTerminalSessions)).toHaveLength(0);
    await expect(access(world.worktree)).rejects.toThrow();
  });

  it("V-08c refuses review.start before creating a cycle", async () => {
    const world = await reviewCycleWorld();
    await seedReviewTasks(world);
    await closeWork(world.setup);
    const start = world.reviewCallerFor(world.setup.ownerId).review.start({ projectId: world.setup.project.id, taskId: world.setup.taskId, requestKey: REQUEST_KEY, reviewer: REVIEWER, fixes: { default: EXECUTOR, byType: [] }, partial: false, allowOpenSessions: false });
    expect(await rejection(start)).toEqual({ code: "PRECONDITION_FAILED", message: WORK_CLOSED_MESSAGE, reason: "work_closed" });
    expect(await world.setup.database.select().from(taskReviewCycles)).toHaveLength(0);
    expect(await world.setup.database.select().from(taskTerminalSessions)).toHaveLength(0);
  });

  it("refuses planRun.start without recording a run", async () => {
    const world = await planRunWorld();
    await closeWork(world.setup);
    await expect(world.service.start(startInput(world))).rejects.toMatchObject({ reason: "work_closed" });
    expect(await runRows(world)).toHaveLength(0);
  });

  it("V-08c refuses opening a plan item and records no session", async () => {
    const world = await workerWorld();
    await seedTaskSet(world, { ids: ["task_01"] });
    const { items } = await seedStoredPlan(world, { items: [{ taskIds: ["task_01"] }] });
    await closeWork(world.setup);
    expect(await rejection(startItem(world, { kind: "plan_item", planItemId: items[0]!.id }))).toEqual({ code: "PRECONDITION_FAILED", message: WORK_CLOSED_MESSAGE, reason: "work_closed" });
    expect(await sessionsOf(world)).toEqual([]);
  });

  it("V-08d refuses publication.start with publication_unavailable/work_closed and records no publication", async () => {
    const { service, work } = await realPublicationFixture();
    await closeWork(work.setup);
    const controller = new PublicationController({ service, authorization: workAuthorizationFor(work.setup).workAuthorization });
    const caller = createTasksRouter(undefined, undefined, { publication: controller }).createCaller({ principal: { userId: work.setup.ownerId, sessionId: work.setup.sessionId }, requestId: "work-closed-test" });
    const start = caller.publication.start({ projectId: work.setup.project.id, taskId: work.setup.taskId, requestKey: REQUEST_KEY, baseBranch: "main", choice: { agent: "claude", model: "opus", effort: "max" } });
    const error = await refusalOf(start);
    expect(error).toMatchObject({ code: "PRECONDITION_FAILED", message: WORK_CLOSED_MESSAGE });
    expect(error.cause).toMatchObject({ reason: "publication_unavailable", fieldErrors: { blockReason: "work_closed" } });
    expect(await work.setup.database.select().from(taskPublications)).toHaveLength(0);
    expect(await work.setup.database.select().from(taskTerminalSessions)).toHaveLength(0);
  });
});
