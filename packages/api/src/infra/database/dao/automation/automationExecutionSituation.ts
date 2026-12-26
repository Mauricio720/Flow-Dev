import { desc, eq } from "drizzle-orm";
import type { ExecutionSituation } from "../../../../application/services/automation/automationSituationTypes";
import { DIRECT_OPEN_STATES, DIRECT_PASSED_STATES } from "../../../../application/services/automation/automationStageState";
import type { Database } from "../../client";
import { taskExecutionReviewRounds, taskExecutionReviews, taskSessionPlanRuns, taskTerminalSessions } from "../../schema";
import { sessionHalt } from "./automationSessionHalt";

const OPERATOR_END_REASON = "other";
const FINAL_REVIEW_STATES = [...DIRECT_PASSED_STATES, "stopped"];
const IDLE: ExecutionSituation = { state: "idle", tasksComplete: false, planRunning: false, verdict: null, sessionId: null, sessionStatus: null, failure: null, pauseReason: null, usageLimited: null, pauseCode: null, endedByOperator: false, startedAt: null, endedAt: null };

type Review = typeof taskExecutionReviews.$inferSelect;
type Run = typeof taskSessionPlanRuns.$inferSelect;

export async function planExecution(database: Database, run: Run | null): Promise<ExecutionSituation> {
  if (!run) return IDLE;
  const session = await sessionOf(database, run.currentSessionId);
  const completed = run.state === "completed";
  return { ...IDLE, ...await sessionHalt(database, session), state: run.state, tasksComplete: completed, planRunning: run.state === "running", sessionId: run.currentSessionId, sessionStatus: session?.status ?? null, failure: run.pauseReason, pauseReason: run.pauseReason, pauseCode: run.pauseCode, endedByOperator: run.pausedBy !== null, endedAt: completed ? run.updatedAt : null, planPausedAt: run.state === "paused" ? run.updatedAt : null };
}

export async function directExecution(database: Database, taskId: string): Promise<ExecutionSituation> {
  const [review] = await database.select().from(taskExecutionReviews).where(eq(taskExecutionReviews.taskId, taskId)).orderBy(desc(taskExecutionReviews.createdAt)).limit(1);
  if (!review) return IDLE;
  const [round, session] = await Promise.all([latestRound(database, review.id), stepSession(database, review)]);
  const open = DIRECT_OPEN_STATES.includes(review.state);
  const endedByOperator = open && session?.status === "ended" && session.endReason === OPERATOR_END_REASON;
  const failure = session?.status === "launch_failed" ? session.launchError : null;
  const endedAt = FINAL_REVIEW_STATES.includes(review.state) ? review.updatedAt : null;
  return { ...IDLE, ...await sessionHalt(database, session), state: review.state, tasksComplete: true, verdict: round?.verdict as ExecutionSituation["verdict"] ?? null, sessionId: session?.id ?? review.executionSessionId, sessionStatus: session?.status ?? null, failure, endedByOperator, startedAt: review.createdAt, endedAt };
}

async function latestRound(database: Database, reviewId: string) {
  const [round] = await database.select({ verdict: taskExecutionReviewRounds.verdict }).from(taskExecutionReviewRounds).where(eq(taskExecutionReviewRounds.reviewId, reviewId)).orderBy(desc(taskExecutionReviewRounds.round)).limit(1);
  return round ?? null;
}

async function stepSession(database: Database, review: Review) {
  const reviewer = review.state === "reviewing" ? await sessionOf(database, review.reviewerSessionId) : null;
  return reviewer?.status === "interrupted" ? reviewer : sessionOf(database, review.executionSessionId);
}

async function sessionOf(database: Database, sessionId: string | null) {
  if (!sessionId) return null;
  const [session] = await database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
  return session ?? null;
}
