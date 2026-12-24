import { and, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { Database } from "../../client";
import { taskManualTestGuides, taskPublications, taskReviewCycles, taskSessionPlanRuns, taskSessionPlans } from "../../schema";

const runs = taskSessionPlanRuns;
const cycles = taskReviewCycles;
const publications = taskPublications;
const guides = taskManualTestGuides;
const RUNNING_CYCLE_STATES = ["reviewing", "executing"];
const NO_PENDING_ACTION = { pendingAction: null, pendingBy: null, pendingAt: null };

export type StageHandover = { taskId: string; hostId: string; actorId: string; reason: string; at: Date };

function plansOf(database: Database, taskId: string) {
  return database.select({ id: taskSessionPlans.id }).from(taskSessionPlans).where(eq(taskSessionPlans.taskId, taskId));
}

async function stopPlan(database: Database, input: StageHandover) {
  const paused = { state: "paused", pauseReason: input.reason, pausedBy: input.actorId, updatedAt: input.at, revision: sql`${runs.revision} + 1` };
  await database.update(runs).set(paused).where(and(inArray(runs.planId, plansOf(database, input.taskId)), eq(runs.state, "running")));
}

async function stopCycles(database: Database, input: StageHandover) {
  const failed = { state: "failed", failure: input.reason, stepStartedAt: input.at, updatedAt: input.at, ...NO_PENDING_ACTION, revision: sql`${cycles.revision} + 1` };
  await database.update(cycles).set(failed).where(and(eq(cycles.taskId, input.taskId), inArray(cycles.state, RUNNING_CYCLE_STATES)));
  const released = { updatedAt: input.at, ...NO_PENDING_ACTION, revision: sql`${cycles.revision} + 1` };
  await database.update(cycles).set(released).where(and(eq(cycles.taskId, input.taskId), isNotNull(cycles.pendingAction)));
}

async function stopPublication(database: Database, input: StageHandover) {
  const blocked = { state: "blocked", reason: input.reason, finishedAt: input.at, revision: sql`${publications.revision} + 1` };
  await database.update(publications).set(blocked).where(and(eq(publications.taskId, input.taskId), eq(publications.state, "publishing")));
}

async function stopGuide(database: Database, input: StageHandover) {
  const failed = { state: "failed", reason: input.reason, finishedAt: input.at, revision: sql`${guides.revision} + 1` };
  await database.update(guides).set(failed).where(and(eq(guides.taskId, input.taskId), or(eq(guides.state, "queued"), eq(guides.state, "generating"))));
}

async function handOverStages(database: Database, input: StageHandover) {
  const { taskId, hostId } = input;
  await database.update(runs).set({ hostId, revision: sql`${runs.revision} + 1` }).where(inArray(runs.planId, plansOf(database, taskId)));
  const latestCycles = database.selectDistinctOn([cycles.kind], { id: cycles.id }).from(cycles).where(eq(cycles.taskId, taskId)).orderBy(cycles.kind, desc(cycles.startedAt));
  await database.update(cycles).set({ hostId, reviewSessionId: null, executeSessionId: null, attempt: sql`${cycles.attempt} + 1`, revision: sql`${cycles.revision} + 1` }).where(inArray(cycles.id, latestCycles));
  const latestPublication = database.select({ id: publications.id }).from(publications).where(eq(publications.taskId, taskId)).orderBy(desc(publications.startedAt)).limit(1);
  await database.update(publications).set({ hostId, revision: sql`${publications.revision} + 1` }).where(inArray(publications.id, latestPublication));
}

export async function moveStages(database: Database, input: StageHandover) {
  await stopPlan(database, input);
  await stopCycles(database, input);
  await stopPublication(database, input);
  await stopGuide(database, input);
  await handOverStages(database, input);
}
