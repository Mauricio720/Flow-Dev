import type { PlanView } from "./planContract";
import { defaultQaRound } from "./qaModel";
import type { QaCycleView } from "./qaContract";
import { reviewIsFinal } from "./reviewModel";
import type { ReviewCycleView } from "./reviewContract";
import type { TaskSetView } from "./taskSetContract";
import { isSetReadable } from "./taskSetModel";

export const DECISION_SUB_TAB_ID = "decision";
export const TIMELINE_SUB_TAB_ID = "timeline";
export const TASKS_SUB_TAB_ID = "tasks";
export const PLAN_SUB_TAB_ID = "plan";
export const PROGRESS_SUB_TAB_ID = "progress";
export const ROUNDS_SUB_TAB_ID = "rounds";
export const QA_PLAN_SUB_TAB_ID = "qa-plan";
export const BUGS_SUB_TAB_ID = "bugs";

export const PLANNING_FLOW_SUB_TAB_ID = DECISION_SUB_TAB_ID;

export function tasksSubTab(view: TaskSetView | null, plan: PlanView | null): string {
  const readable = view?.set != null && isSetReadable(view.set);
  const hasSession = (plan?.items.length ?? 0) > 0;
  return readable && hasSession ? PLAN_SUB_TAB_ID : TASKS_SUB_TAB_ID;
}

export function reviewSubTab(cycle: ReviewCycleView | null): string {
  if (cycle === null || !reviewIsFinal(cycle.state)) return PROGRESS_SUB_TAB_ID;
  return cycle.rounds.some((round) => round.reportPath !== null) ? ROUNDS_SUB_TAB_ID : PROGRESS_SUB_TAB_ID;
}

export function qaSubTab(cycle: QaCycleView | null): string {
  if (cycle === null) return QA_PLAN_SUB_TAB_ID;
  return defaultQaRound(cycle.rounds) === null ? QA_PLAN_SUB_TAB_ID : ROUNDS_SUB_TAB_ID;
}
