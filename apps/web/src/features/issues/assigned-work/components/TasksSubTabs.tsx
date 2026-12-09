"use client";

import type { TaskDetail } from "../contract";
import type { ExecutionPlanState } from "../hooks/useExecutionPlan";
import type { TaskSetState } from "../hooks/useTaskSet";
import type { StageSubTabsConfig } from "../stageBarContract";
import { SUB_TAB_LABELS, TASKS_BAR_COPY } from "../stageBarCopy";
import { PLAN_SUB_TAB_ID, TASKS_SUB_TAB_ID, tasksSubTab } from "../subTabModel";
import type { TaskSetView } from "../taskSetContract";
import { isSetReadable } from "../taskSetModel";
import type { TerminalScope } from "../terminalContract";
import { ExecutionPlanEditor } from "./ExecutionPlanEditor";
import { TasksStage } from "./TasksStage";

type Input = { scope: TerminalScope; detail: TaskDetail; view: TaskSetView; plan: ExecutionPlanState; reader: boolean; source: TaskSetState; onOpened: () => Promise<void> };

export function tasksSubTabs({ scope, detail, view, plan, reader, source, onOpened }: Input): StageSubTabsConfig {
  const set = view.set !== null && isSetReadable(view.set) ? view.set : null;
  return {
    label: TASKS_BAR_COPY.subTabsLabel,
    flowId: tasksSubTab(view, plan.view),
    items: [
      { id: TASKS_SUB_TAB_ID, label: SUB_TAB_LABELS.tasks, panel: <TasksStage scope={scope} detail={detail} source={source} /> },
      { id: PLAN_SUB_TAB_ID, label: SUB_TAB_LABELS.plan, disabled: set === null, panel: set ? <ExecutionPlanEditor detail={detail} set={set} reader={reader} state={plan} onOpened={onOpened} /> : null },
    ],
  };
}
