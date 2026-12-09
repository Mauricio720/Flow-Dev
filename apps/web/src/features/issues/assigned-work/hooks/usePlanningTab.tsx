"use client";

import { useState } from "react";
import { planningBarContent } from "../components/PlanningActions";
import { planningSubTabs } from "../components/PlanningStage";
import type { TaskDetail } from "../contract";
import { planningLifecycle } from "../planningModel";
import type { SubTabFocus } from "../stageBarContract";
import { PLANNING_TAB_ID, PLANNING_TAB_LABEL, planningTabState, type StageTab } from "../stageTabs";
import { DECISION_SUB_TAB_ID } from "../subTabModel";
import type { PlanningActions } from "./usePlanningActions";

type Input = { detail: TaskDetail; actions: PlanningActions | null; started: boolean; onRefresh: () => void };

const FIRST_FOCUS: SubTabFocus = { id: DECISION_SUB_TAB_ID, nonce: 0 };

export function usePlanningTab({ detail, actions, started, onRefresh }: Input): StageTab | null {
  const [choosing, setChoosing] = useState(false);
  const [focus, setFocus] = useState(FIRST_FOCUS);
  const lifecycle = planningLifecycle(detail.planning);
  if (lifecycle === null) return null;
  const changeRoute = () => {
    setChoosing(true);
    setFocus((current) => ({ id: DECISION_SUB_TAB_ID, nonce: current.nonce + 1 }));
  };
  const bar = planningBarContent({ detail, actions, started, onRefresh, onChangeRoute: changeRoute });
  const subTabs = planningSubTabs({ detail, actions, focus, choosing, onChoosingChange: setChoosing, onRefresh });
  return { id: PLANNING_TAB_ID, label: PLANNING_TAB_LABEL, state: planningTabState(detail.planning, lifecycle), bar, panel: null, subTabs };
}
