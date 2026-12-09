"use client";

import type { TaskDetail } from "../contract";
import type { ExecutionPlanState } from "../hooks/useExecutionPlan";
import { usePlanSelectionDialog } from "../hooks/usePlanSelectionDialog";
import { planEditHandlers } from "../planEditHandlers";
import { assignedIds, newItemChoice } from "../planEditorModel";
import { PLAN_HEADING, STALE_NOTICE } from "../planCopy";
import type { TaskSetData } from "../taskSetContract";
import type { AgentOption } from "../terminalContract";
import { PlanFolderChange } from "./PlanFolderChange";
import { PlanHeader } from "./PlanHeader";
import { PlanNewSessionButton } from "./PlanNewSessionButton";
import { PlanSessionList } from "./PlanSessionList";
import { PlanSessionTasksHost } from "./PlanSessionTasksHost";
import { PlanShortcuts } from "./PlanShortcuts";
import { UnassignedTasks } from "./UnassignedTasks";

const unavailableReasons = (agents: AgentOption[]) => agents.flatMap((agent) => (!agent.available && agent.reason ? [agent.reason] : []));

type Props = { detail: TaskDetail; set: TaskSetData; reader: boolean; state: ExecutionPlanState; onOpened?: () => Promise<void> | void };

export function ExecutionPlanEditor({ detail, set, reader, state, onOpened }: Props) {
  const selection = usePlanSelectionDialog();
  const { view, plan, edit } = state;
  if (!view || !plan) return state.failure ? <p role="alert" className="text-sm text-destructive">{state.failure}</p> : null;
  const canEdit = view.canEdit && !reader;
  const taskIds = set.tasks.map((task) => task.id);
  const assigned = assignedIds(plan);
  const edits = planEditHandlers(edit, taskIds);
  const opened = async () => {
    await state.refresh();
    await onOpened?.();
  };
  return (
    <section aria-label={PLAN_HEADING} className="space-y-4">
      <PlanHeader count={plan.items.length} />
      {view.stale ? <p role="status" className="rounded-xl border border-clarify/40 bg-clarify-wash px-4 py-3 text-sm text-clarify-ink">{STALE_NOTICE}</p> : null}
      {view.folderChange ? <PlanFolderChange change={view.folderChange} canEdit={canEdit} busy={state.saving} onAdopt={() => void state.adopt()} /> : null}
      {canEdit ? <PlanShortcuts agents={view.agents} initialChoice={newItemChoice(plan)} onAllInOne={edits.allInOne} onOnePerTask={edits.onePerTask} onSameChoice={edits.sameChoice} /> : null}
      {canEdit ? unavailableReasons(view.agents).map((reason) => <p key={reason} className="text-xs text-ink-3">{reason}</p>) : null}
      <PlanSessionList view={view} plan={plan} tasks={set.tasks} detail={detail} canEdit={canEdit} canStart={canEdit && !state.dirty} edits={edits} selection={selection} onOpened={opened} />
      {canEdit ? <PlanNewSessionButton onAdd={edits.addSession} /> : null}
      <UnassignedTasks taskIds={taskIds.filter((taskId) => !assigned.has(taskId))} tasks={set.tasks} editable={canEdit} onMove={edits.move} />
      <PlanSessionTasksHost selection={selection} plan={plan} tasks={set.tasks} onSetTasks={edits.setTasks} />
    </section>
  );
}
