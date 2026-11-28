import type { PlanningRoute } from "../tasks/planningContracts";
import { TaskError } from "../tasks/taskErrors";

export type ReviewBasis = "tasks" | "criteria" | "issue";
export type ApprovedCriteriaRef = { id: string; path: string; approvedBy: string | null; approvedAt: Date | null };
export type ReviewPlanningFacts = { route: PlanningRoute; issueNumber: number; approvedCriteria: ApprovedCriteriaRef | null };
export type ReviewTarget = { basis: ReviewBasis; folder: string; criteriaId: string | null };

const DIRECT_ROUTE: PlanningRoute = "direct_execution";
const CRITERIA_FILE_SUFFIX = "/criterios.md";

export function isDirectReview(facts: ReviewPlanningFacts | null): facts is ReviewPlanningFacts {
  return facts?.route === DIRECT_ROUTE;
}

export function criteriaFolder(path: string): string {
  return path.endsWith(CRITERIA_FILE_SUFFIX) ? path.slice(0, -CRITERIA_FILE_SUFFIX.length) : path;
}

export function issueReviewFolder(issueNumber: number): string {
  return `docs/specs/issue-${issueNumber}`;
}

export function directReviewTarget(facts: ReviewPlanningFacts, withoutCriteria: boolean): ReviewTarget {
  const criteria = facts.approvedCriteria;
  if (criteria) return { basis: "criteria", folder: criteriaFolder(criteria.path), criteriaId: criteria.id };
  if (!withoutCriteria) throw new TaskError("review_criteria_missing");
  return { basis: "issue", folder: issueReviewFolder(facts.issueNumber), criteriaId: null };
}

export function upcomingBasis(facts: ReviewPlanningFacts | null): ReviewBasis | null {
  if (!isDirectReview(facts)) return "tasks";
  return facts.approvedCriteria ? "criteria" : null;
}
