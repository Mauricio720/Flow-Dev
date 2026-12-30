import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ReviewCycleView, ReviewRoundView } from "../../../../application/services/review/reviewCycleView";
import type { IntegrationView } from "../../../../application/database/dao/reviewCycleDao";
import type { CycleStepRole, ReviewCycleKind } from "../../../../application/services/review/reviewCycleTypes";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskArtifactVersions, taskBaseIntegrations, taskReviewCycles, taskReviewRounds, taskTerminalSessions, taskWorktreeChoices, users } from "../../schema";
import { fixDefaults } from "../../../../application/services/review/reviewFixChoices";
import { DrizzleReviewFixBatchDao } from "./drizzleReviewFixBatchDao";
import { roundBatches, stepBatch } from "../../../../application/services/review/reviewBatchView";

const reviewSession = alias(taskTerminalSessions, "review_session");
const executeSession = alias(taskTerminalSessions, "execute_session");

export function roleFor(state: string, stepRole: string, kind: ReviewCycleKind = "review"): CycleStepRole {
  if (kind === "regression" && state === "executing" && stepRole === "integrate") return "integrate";
  if (kind === "qa") return state === "executing" || state === "caveats" ? "execute" : stepRole as CycleStepRole;
  if (state === "reviewing") return kind === "regression" ? "regression" : "review";
  if (state === "executing" || state === "caveats") return "execute";
  return stepRole as CycleStepRole;
}

type RoundRow = { number: number; verdict: string | null; reportPath: string | null; reportArtifactId: string | null; reportVersionId: string | null; at: Date | null; reviewSessionId: string | null; executeSessionId: string | null };

function roundView(row: RoundRow, batches: ReviewRoundView["batches"]): ReviewRoundView {
  return { ...row, at: row.at?.toISOString() ?? null, verdict: row.verdict as ReviewRoundView["verdict"], batches };
}

export async function readReviewCycleView(database: Database, cycleId: string, kind: ReviewCycleKind = "review"): Promise<ReviewCycleView | null> {
  const [row] = await database.select({ cycle: taskReviewCycles, criteriaPath: taskAcceptanceCriteria.path, reviewStatus: reviewSession.status, executeStatus: executeSession.status }).from(taskReviewCycles).leftJoin(taskAcceptanceCriteria, eq(taskAcceptanceCriteria.id, taskReviewCycles.criteriaId)).leftJoin(reviewSession, eq(reviewSession.id, taskReviewCycles.reviewSessionId)).leftJoin(executeSession, eq(executeSession.id, taskReviewCycles.executeSessionId)).where(and(eq(taskReviewCycles.id, cycleId), eq(taskReviewCycles.kind, kind))).limit(1);
  if (!row) return null;
  const rounds = await database.select({ number: taskReviewRounds.number, verdict: taskReviewRounds.verdict, reportPath: taskReviewRounds.reportPath, reportArtifactId: taskArtifactVersions.artifactId, reportVersionId: taskReviewRounds.reportVersionId, at: taskReviewRounds.reviewedAt, reviewSessionId: taskReviewRounds.reviewSessionId, executeSessionId: taskReviewRounds.executeSessionId }).from(taskReviewRounds).leftJoin(taskArtifactVersions, eq(taskArtifactVersions.id, taskReviewRounds.reportVersionId)).where(eq(taskReviewRounds.cycleId, cycleId)).orderBy(desc(taskReviewRounds.number));
  const batchDao = new DrizzleReviewFixBatchDao(database);
  const [labels, batchRows] = await Promise.all([batchDao.listLabels(cycleId), batchDao.listBatches(cycleId)]);
  const cycle = row.cycle;
  const role = roleFor(cycle.state, cycle.stepRole, kind);
  const reviewRole = role !== "execute" && role !== "integrate";
  const sessionId = reviewRole ? cycle.reviewSessionId : cycle.executeSessionId;
  const sessionStatus = reviewRole ? row.reviewStatus : row.executeStatus;
  const fixes = fixDefaults({ lastCycle: { executor: { agent: cycle.executorAgent as "claude" | "codex", model: cycle.executorModel, effort: cycle.executorEffort } }, labels });
  const cycleState = cycle.state as ReviewCycleView["state"];
  const roundViews = rounds.map((round) => roundView(round, roundBatches({ rows: batchRows, cycleState, fixes, round: round.number })));
  return { id: cycle.id, state: cycleState, partial: cycle.partial, basis: cycle.basis as ReviewCycleView["basis"], criteriaPath: row.criteriaPath, round: cycle.round, revision: cycle.revision, reviewer: { agent: cycle.reviewerAgent as "claude" | "codex", model: cycle.reviewerModel, effort: cycle.reviewerEffort }, ...(kind === "qa" ? { executor: { agent: cycle.executorAgent as "claude" | "codex", model: cycle.executorModel, effort: cycle.executorEffort } } : {}), fixes, step: { role, sessionId, sessionStatus: sessionStatus as ReviewCycleView["step"]["sessionStatus"], batch: stepBatch({ rows: batchRows, fixes }) }, sessions: { review: cycle.reviewSessionId, execute: cycle.executeSessionId }, pendingAction: cycle.pendingAction as ReviewCycleView["pendingAction"], failure: cycle.failure, stopReason: cycle.stopReason, rounds: roundViews, startedAt: cycle.startedAt.toISOString(), endedAt: cycle.endedAt?.toISOString() ?? null };
}

const CONFLICT_STORY_RESULTS = ["resolving", "failed", "resolved"];

function roundIntegrationOf<T extends { result: string }>(newestFirst: T[]) {
  return newestFirst.find((record) => CONFLICT_STORY_RESULTS.includes(record.result)) ?? newestFirst.find((record) => record.result === "integrated") ?? newestFirst[0];
}

function viewedPullRequests(record: { pullRequests: unknown; baseSha: string | null }, workMode: string | null | undefined): IntegrationView["pullRequests"] {
  const compared = workMode === "worktree" && record.baseSha !== null;
  return record.pullRequests as IntegrationView["pullRequests"] ?? (compared ? null : []);
}

export async function readRegressionCycleView(database: Database, cycleId: string) {
  const view = await readReviewCycleView(database, cycleId, "regression");
  if (!view) return null;
  const [cycle] = await database.select({ endedBy: taskReviewCycles.endedBy, stepRole: taskReviewCycles.stepRole, workMode: taskWorktreeChoices.mode }).from(taskReviewCycles).leftJoin(taskWorktreeChoices, eq(taskWorktreeChoices.taskId, taskReviewCycles.taskId)).where(eq(taskReviewCycles.id, cycleId)).limit(1);
  const [actor] = cycle?.endedBy ? await database.select({ name: users.name, displayName: users.displayName }).from(users).where(eq(users.id, cycle.endedBy)).limit(1) : [];
  const records = await database.select().from(taskBaseIntegrations).where(eq(taskBaseIntegrations.cycleId, cycleId)).orderBy(desc(taskBaseIntegrations.createdAt));
  const integration = (record: typeof records[number] | undefined): IntegrationView | null => record ? { id: record.id, baseBranch: record.baseBranch, baseSha: record.baseSha, result: record.result as IntegrationView["result"], files: record.files as IntegrationView["files"], extraFiles: record.extraFiles as string[], pullRequests: viewedPullRequests(record, cycle?.workMode), failure: record.failure, at: record.createdAt.toISOString() } : null;
  return { ...view, endedByName: actor?.displayName ?? actor?.name ?? null, stepRole: cycle?.stepRole as CycleStepRole, integration: integration(records[0]), rounds: view.rounds.map((round) => ({ ...round, integration: integration(roundIntegrationOf(records.filter((record) => record.round === round.number))) })) };
}
