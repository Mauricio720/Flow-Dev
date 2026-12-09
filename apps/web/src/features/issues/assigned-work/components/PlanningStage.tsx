"use client";

import { PLANNING_BAR_COPY, SUB_TAB_LABELS } from "../stageBarCopy";
import type { StageSubTabsConfig, SubTabFocus } from "../stageBarContract";
import { DECISION_SUB_TAB_ID, PLANNING_FLOW_SUB_TAB_ID, TIMELINE_SUB_TAB_ID } from "../subTabModel";
import { PlanningDecisionPanel, type PlanningPanelProps } from "./PlanningDecisionPanel";
import { PlanningTimeline } from "./PlanningTimeline";

type Props = PlanningPanelProps & { focus: SubTabFocus | null };

export function planningSubTabs({ focus, ...panel }: Props): StageSubTabsConfig {
  return {
    label: PLANNING_BAR_COPY.subTabsLabel,
    flowId: PLANNING_FLOW_SUB_TAB_ID,
    focus,
    items: [
      { id: DECISION_SUB_TAB_ID, label: SUB_TAB_LABELS.decision, panel: <PlanningDecisionPanel {...panel} /> },
      { id: TIMELINE_SUB_TAB_ID, label: SUB_TAB_LABELS.timeline, panel: <PlanningTimeline detail={panel.detail} reader={panel.actions === null} /> },
    ],
  };
}
