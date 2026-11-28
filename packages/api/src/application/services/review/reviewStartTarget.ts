import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import { directReviewTarget, isDirectReview, type ReviewPlanningFacts, type ReviewTarget } from "./reviewBasis";
import { requireCompleteTasks, requireReadableTaskSet } from "./reviewStartChecks";

export type ReviewPlanningSource = { reviewFacts(taskId: string): Promise<ReviewPlanningFacts | null> };
type TargetInput = { taskId: string; partial: boolean; withoutCriteria: boolean };
type TargetDeps = { planning: ReviewPlanningSource; taskSets: Pick<TaskSetLoader, "load"> };

export async function resolveReviewTarget(deps: TargetDeps, input: TargetInput): Promise<ReviewTarget> {
  const facts = await deps.planning.reviewFacts(input.taskId);
  if (isDirectReview(facts)) return directReviewTarget(facts, input.withoutCriteria);
  const set = requireReadableTaskSet(await deps.taskSets.load(input.taskId));
  requireCompleteTasks(set, input.partial);
  return { basis: "tasks", folder: set.folder, criteriaId: null };
}
