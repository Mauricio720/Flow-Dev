import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ReviewCycleView, ReviewRoundView } from "../../../../application/services/review/reviewCycleView";
import type { CycleStepRole, ReviewCycleKind } from "../../../../application/services/review/reviewCycleTypes";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskArtifactVersions, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../../schema";

const reviewSession = alias(taskTerminalSessions, "review_session");
const executeSession = alias(taskTerminalSessions, "execute_session");

export function roleFor(state: string, stepRole: string, kind: ReviewCycleKind = "review"): CycleStepRole {
  if (kind === "qa") return state === "executing" || state === "caveats" ? "execute" : stepRole as CycleStepRole;
  if (state === "reviewing") return "review";
  if (state === "executing" || state === "caveats") return "execute";
  return stepRole as CycleStepRole;
}

function roundView(row: { number: number; verdict: string | null; reportPath: string | null; reportArtifactId: string | null; reportVersionId: string | null; at: Date | null; reviewSessionId: string | null; executeSessionId: string | null }): ReviewRoundView {
  return { ...row, at: row.at?.toISOString() ?? null, verdict: row.verdict as ReviewRoundView["verdict"] };
}

export async function readReviewCycleView(database: Database, cycleId: string, kind: ReviewCycleKind = "review"): Promise<ReviewCycleView | null> {
  const [row] = await database.select({ cycle: taskReviewCycles, criteriaPath: taskAcceptanceCriteria.path, reviewStatus: reviewSession.status, executeStatus: executeSession.status }).from(taskReviewCycles).leftJoin(taskAcceptanceCriteria, eq(taskAcceptanceCriteria.id, taskReviewCycles.criteriaId)).leftJoin(reviewSession, eq(reviewSession.id, taskReviewCycles.reviewSessionId)).leftJoin(executeSession, eq(executeSession.id, taskReviewCycles.executeSessionId)).where(and(eq(taskReviewCycles.id, cycleId), eq(taskReviewCycles.kind, kind))).limit(1);
  if (!row) return null;
  const rounds = await database.select({ number: taskReviewRounds.number, verdict: taskReviewRounds.verdict, reportPath: taskReviewRounds.reportPath, reportArtifactId: taskArtifactVersions.artifactId, reportVersionId: taskReviewRounds.reportVersionId, at: taskReviewRounds.reviewedAt, reviewSessionId: taskReviewRounds.reviewSessionId, executeSessionId: taskReviewRounds.executeSessionId }).from(taskReviewRounds).leftJoin(taskArtifactVersions, eq(taskArtifactVersions.id, taskReviewRounds.reportVersionId)).where(eq(taskReviewRounds.cycleId, cycleId)).orderBy(desc(taskReviewRounds.number));
  const cycle = row.cycle;
  const role = roleFor(cycle.state, cycle.stepRole, kind);
  const reviewRole = role === "review" || role === "qa_plan" || role === "qa";
  const sessionId = reviewRole ? cycle.reviewSessionId : cycle.executeSessionId;
  const sessionStatus = reviewRole ? row.reviewStatus : row.executeStatus;
  return { id: cycle.id, state: cycle.state as ReviewCycleView["state"], partial: cycle.partial, basis: cycle.basis as ReviewCycleView["basis"], criteriaPath: row.criteriaPath, round: cycle.round, revision: cycle.revision, reviewer: { agent: cycle.reviewerAgent as "claude" | "codex", model: cycle.reviewerModel, effort: cycle.reviewerEffort }, executor: { agent: cycle.executorAgent as "claude" | "codex", model: cycle.executorModel, effort: cycle.executorEffort }, step: { role, sessionId, sessionStatus: sessionStatus as ReviewCycleView["step"]["sessionStatus"] }, sessions: { review: cycle.reviewSessionId, execute: cycle.executeSessionId }, pendingAction: cycle.pendingAction as ReviewCycleView["pendingAction"], failure: cycle.failure, stopReason: cycle.stopReason, rounds: rounds.map(roundView), startedAt: cycle.startedAt.toISOString(), endedAt: cycle.endedAt?.toISOString() ?? null };
}
