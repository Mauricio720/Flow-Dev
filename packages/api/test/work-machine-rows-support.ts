import { join, dirname } from "node:path";
import type { PgTable } from "drizzle-orm/pg-core";
import { expect } from "vitest";
import type { Database } from "../src/infra/database/client";
import { taskAcceptanceCriteria, taskAccountFailover, taskAgentAccounts, taskExecutionReviews, taskMachines, taskManualTestGuides, taskOperations, taskPlanningDecisions, taskPublications, taskReviewCycles, taskRouteSwitches, taskSessionPlanRuns, taskSessionPlans, taskTerminalMessages, taskTerminalRequests, taskTerminalSessions, taskWorktreeChoices, tasks } from "../src/infra/database/schema";
import { CASA, checkoutsForMachines } from "./two-machines-support";
import { twoMachines } from "./work-transfer-machines-support";
import { setChoice } from "./worktree-support";

const WORK_TABLES: PgTable[] = [tasks, taskOperations, taskPlanningDecisions, taskMachines, taskTerminalSessions, taskTerminalMessages, taskTerminalRequests, taskRouteSwitches, taskAcceptanceCriteria, taskExecutionReviews, taskSessionPlans, taskSessionPlanRuns, taskReviewCycles, taskPublications, taskManualTestGuides, taskWorktreeChoices, taskAgentAccounts, taskAccountFailover];

export function workRows(database: Database) {
  return Promise.all(WORK_TABLES.map((table) => database.select().from(table)));
}

export async function expectRefusedBy(owner: string, operation: Promise<unknown>) {
  await expect(operation).rejects.toMatchObject({ code: "PRECONDITION_FAILED", message: expect.stringContaining(owner), cause: { reason: "work_on_other_machine", fieldErrors: { machine: owner } } });
}

export const ownerRows = (database: Database) => database.select({ hostId: taskMachines.hostId, version: taskMachines.version }).from(taskMachines);

export async function unownedWorktreeWork() {
  const world = await twoMachines();
  const { database, project, ownerId } = world.setup;
  await database.delete(taskMachines);
  await setChoice(world.setup, "worktree");
  const checkouts = checkoutsForMachines(database);
  await checkouts.casa.save({ userId: ownerId, projectId: project.id, path: world.casa, verifiedAt: new Date() });
  await checkouts.notebook.save({ userId: ownerId, projectId: project.id, path: world.notebook, verifiedAt: new Date() });
  const claimByCasa = () => database.insert(taskMachines).values({ taskId: world.setup.taskId, hostId: CASA, assignedBy: ownerId });
  return { ...world, claimByCasa, casaWorktree: join(dirname(world.casa), "shop-worktrees", "issue-41") };
}
