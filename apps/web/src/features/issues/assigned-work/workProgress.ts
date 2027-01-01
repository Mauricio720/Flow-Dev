import type { ActiveItem, WorkStage } from "./contract";
import { NOT_PLANNED_HEADLINE, PLANNING_HEADLINE, READER_WAITING_HEADLINE, SPEC_READY_HEADLINE, STAGE_LABEL } from "./progressCopy";
import { reviewProgressHeadline, sessionHeadline, tasksHeadline } from "./progressHeadlines";
import { REVIEW_NOT_STARTED } from "./reviewCopy";
import { READER_TAB_STATE_LABELS, STAGE_TAB_STATE_LABELS, type StageTabState } from "./stageTabs";

export type ProgressSummary = { state: StageTabState; badge: string; headline: string };

const WAITING_STATE: StageTabState = "yours";

const STAGE_HEADLINE: Record<WorkStage, (item: ActiveItem) => string> = {
  planning: (item) => (item.stage && PLANNING_HEADLINE[item.stage]) || NOT_PLANNED_HEADLINE,
  spec: () => SPEC_READY_HEADLINE,
  tasks: (item) => tasksHeadline(item.progress.tasks),
  execution: (item) => sessionHeadline(item.progress.session),
  review: (item) => (item.progress.review ? reviewProgressHeadline(item.progress.review) : REVIEW_NOT_STARTED),
};

export function observedBadge({ stage, stageState }: ActiveItem["progress"]) {
  return `${STAGE_LABEL[stage]} · ${READER_TAB_STATE_LABELS[stageState]}`;
}

export function progressSummary(item: ActiveItem, operator: boolean): ProgressSummary {
  const { stage, stageState: state } = item.progress;
  const labels = operator ? STAGE_TAB_STATE_LABELS : READER_TAB_STATE_LABELS;
  const waitingOnOperator = !operator && state === WAITING_STATE;
  const headline = waitingOnOperator ? READER_WAITING_HEADLINE : STAGE_HEADLINE[stage](item);
  return { state, badge: `${STAGE_LABEL[stage]} · ${labels[state]}`, headline };
}
