import { MANUAL_TEST_TAB_ID, PLANNING_TAB_ID, PUBLICATION_TAB_ID, QA_TAB_ID, REGRESSION_TAB_ID, REVIEW_TAB_ID, SPEC_TAB_ID, TASKS_TAB_ID } from "./stageTabs";

export type StageTone = { mark: string; ink: string; chip: string; frame: string };

const NEUTRAL_TONE: StageTone = { mark: "bg-ink-3", ink: "text-ink", chip: "bg-ink/5 text-ink-2", frame: "border-line" };

const STAGE_TONE: Record<string, StageTone> = {
  [PLANNING_TAB_ID]: { mark: "bg-stage-planning", ink: "text-stage-planning-ink", chip: "bg-stage-planning-wash text-stage-planning-ink", frame: "border-stage-planning/50" },
  [SPEC_TAB_ID]: { mark: "bg-stage-spec", ink: "text-stage-spec-ink", chip: "bg-stage-spec-wash text-stage-spec-ink", frame: "border-stage-spec/50" },
  [TASKS_TAB_ID]: { mark: "bg-stage-tasks", ink: "text-stage-tasks-ink", chip: "bg-stage-tasks-wash text-stage-tasks-ink", frame: "border-stage-tasks/50" },
  [REVIEW_TAB_ID]: { mark: "bg-stage-review", ink: "text-stage-review-ink", chip: "bg-stage-review-wash text-stage-review-ink", frame: "border-stage-review/50" },
  [QA_TAB_ID]: { mark: "bg-stage-qa", ink: "text-stage-qa-ink", chip: "bg-stage-qa-wash text-stage-qa-ink", frame: "border-stage-qa/50" },
  [MANUAL_TEST_TAB_ID]: { mark: "bg-stage-manual-test", ink: "text-stage-manual-test-ink", chip: "bg-stage-manual-test-wash text-stage-manual-test-ink", frame: "border-stage-manual-test/50" },
  [REGRESSION_TAB_ID]: { mark: "bg-stage-regression", ink: "text-stage-regression-ink", chip: "bg-stage-regression-wash text-stage-regression-ink", frame: "border-stage-regression/50" },
  [PUBLICATION_TAB_ID]: { mark: "bg-merge", ink: "text-merge-ink", chip: "bg-merge-wash text-merge-ink", frame: "border-merge/50" },
};

export const stageToneOf = (tabId: string) => STAGE_TONE[tabId] ?? NEUTRAL_TONE;
