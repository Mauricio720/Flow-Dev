"use client";

import type { AutomationPlanSessions } from "../automationContext";
import type { TaskDetail } from "../contract";
import type { PlanView } from "../planContract";
import { SPEC_TAB_ID, SPEC_TAB_LABEL, TASKS_TAB_ID, TASKS_TAB_LABEL, tasksTabState, type StageTab } from "../stageTabs";
import { hasTasksTab, isSetReadable } from "../taskSetModel";
import { idleTaskSessionIds } from "../idleTaskSessions";
import type { TaskSetView } from "../taskSetContract";
import type { TerminalScope } from "../terminalContract";
import { specBarContent, tasksBarContent, type TasksBarContext } from "../components/TasksBarActions";
import { SpecStage } from "../components/SpecStage";
import { TasksStage } from "../components/TasksStage";
import { useExecutionPlan } from "./useExecutionPlan";
import { usePlanRun } from "./usePlanRun";
import { useTaskSet } from "./useTaskSet";

type Input = { detail: TaskDetail; approved: boolean; reader: boolean; refresh: () => Promise<void> };
type TasksTab = { view: TaskSetView | null; tab: StageTab | null; specTab: StageTab | null; hasSet: boolean; readable: boolean; idleSessionIds: readonly string[]; planSessions: AutomationPlanSessions | null };

function specTabOf(scope: TerminalScope, context: TasksBarContext): StageTab {
  const panel = <SpecStage scope={scope} specs={context.view.specs} />;
  return { id: SPEC_TAB_ID, label: SPEC_TAB_LABEL, state: "done", panel, bar: specBarContent(context) };
}

const planRevision = (view: PlanView) => `${view.version}:${view.unassigned.length}`;

const NONE: TasksTab = { view: null, tab: null, specTab: null, hasSet: false, readable: false, idleSessionIds: [], planSessions: null };

export function useTasksTab({ detail, approved, reader, refresh }: Input): TasksTab {
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  const set = useTaskSet(scope, { enabled: approved, poll: true });
  const view = set.data;
  const readable = view?.set != null && isSetReadable(view.set);
  const plan = useExecutionPlan(scope, { enabled: approved && readable });
  const run = usePlanRun({ scope, view: plan.view, onChanged: plan.refresh });
  const reload = async () => {
    await set.refresh();
    await refresh();
  };
  if (!hasTasksTab(view)) return NONE;
  const context: TasksBarContext = { detail, view, plan, run, reader, onOpened: reload };
  const state = tasksTabState(view);
  const panel = <TasksStage scope={scope} detail={detail} source={set} plan={{ state: plan, reader, onOpened: reload }} />;
  const tab: StageTab = { id: TASKS_TAB_ID, label: TASKS_TAB_LABEL, state, panel, bar: tasksBarContent(context) };
  const specTab = view.specs.length === 0 ? null : specTabOf(scope, context);
  const idleSessionIds = idleTaskSessionIds({ sessions: detail.execution.sessions, readable, run: plan.view?.run });
  const planSessions = plan.view ? { choices: plan.view.items.map((item) => item.choice), dirty: plan.dirty, revision: planRevision(plan.view) } : null;
  return { view, tab, specTab, hasSet: view.set !== null, readable, idleSessionIds, planSessions };
}

