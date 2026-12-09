import type { TaskDetail } from "../contract";
import type { ReviewGetView } from "../reviewContract";
import type { StageSubTabsConfig } from "../stageBarContract";
import { REVIEW_BAR_COPY, SUB_TAB_LABELS } from "../stageBarCopy";
import { PROGRESS_SUB_TAB_ID, ROUNDS_SUB_TAB_ID, reviewSubTab } from "../subTabModel";
import { ReviewProgress } from "./ReviewProgress";
import { ReviewRounds } from "./ReviewRounds";

type Input = { detail: TaskDetail; view: ReviewGetView };

export function reviewSubTabs({ detail, view }: Input): StageSubTabsConfig {
  return {
    label: REVIEW_BAR_COPY.subTabsLabel,
    flowId: reviewSubTab(view.cycle),
    items: [
      { id: PROGRESS_SUB_TAB_ID, label: SUB_TAB_LABELS.progress, panel: <ReviewProgress detail={detail} view={view} /> },
      { id: ROUNDS_SUB_TAB_ID, label: SUB_TAB_LABELS.rounds, panel: <ReviewRounds detail={detail} cycle={view.cycle} /> },
    ],
  };
}
