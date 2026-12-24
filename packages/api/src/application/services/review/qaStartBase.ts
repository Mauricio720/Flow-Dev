import type { ExecutionReviewDao } from "../../database/dao/executionReviewDao";
import type { ReviewCycleDao } from "../../database/dao/reviewCycleDao";
import { TaskError, type TaskErrorReason } from "../tasks/taskErrors";
import { directReviewTarget, type ReviewBasis } from "./reviewBasis";
import type { ReviewPlanningSource } from "./reviewStartTarget";
import { isExecutionReviewFinished, requireApprovedReview } from "./qaStartChecks";

export type QaBase = { tasksFolder: string; basis: ReviewBasis; criteriaId: string | null };
export type QaBaseDeps = { cycles: Pick<ReviewCycleDao, "findLatestByKind">; executionReviews: Pick<ExecutionReviewDao, "findLatestForTask">; planning: ReviewPlanningSource };

export async function resolveQaBase(deps: QaBaseDeps, taskId: string, gateReason: TaskErrorReason = "qa_gate_closed"): Promise<QaBase> {
  const executionReview = await deps.executionReviews.findLatestForTask(taskId);
  if (!executionReview) return reviewCycleBase(await deps.cycles.findLatestByKind(taskId, "review"), gateReason);
  if (!isExecutionReviewFinished(executionReview)) throw new TaskError(gateReason);
  const facts = await deps.planning.reviewFacts(taskId);
  if (!facts) throw new TaskError(gateReason);
  const target = directReviewTarget(facts, false);
  return { tasksFolder: target.folder, basis: target.basis, criteriaId: target.criteriaId };
}

function reviewCycleBase(review: Awaited<ReturnType<ReviewCycleDao["findLatestByKind"]>>, gateReason: TaskErrorReason): QaBase {
  const approved = requireApprovedReview(review, gateReason);
  return { tasksFolder: approved.tasksFolder, basis: approved.basis, criteriaId: approved.criteriaId };
}
