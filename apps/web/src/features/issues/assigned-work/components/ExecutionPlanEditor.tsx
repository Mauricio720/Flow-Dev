"use client";

import type { TaskDetail } from "../contract";
import type { ExecutionPlanState } from "../hooks/useExecutionPlan";
import type { PlanBoard } from "../hooks/usePlanBoard";
import { planEditHandlers } from "../planEditHandlers";
import { newItemChoice } from "../planEditorModel";
import { NO_SESSIONS_READER_TEXT, NO_SESSIONS_TEXT, PLAN_HEADING, STALE_NOTICE } from "../planCopy";
import type { TaskSetData } from "../taskSetContract";
import type { AgentOption } from "../terminalContract";
import { NewSessionZone } from "./NewSessionZone";
import { PlanFolderChange } from "./PlanFolderChange";
import { PlanHeader } from "./PlanHeader";
import { PlanSessionList } from "./PlanSessionList";
import { PlanShortcuts } from "./PlanShortcuts";

const unavailableReasons = (agents: AgentOption[]) => agents.flatMap((agent) => (!agent.available && agent.reason ? [agent.reason] : []));

type Props = { detail: TaskDetail; set: TaskSetData; board: PlanBoard; state: ExecutionPlanState; onOpened?: () => Promise<void> | void };

export function ExecutionPlanEditor({ detail, set, board, state, onOpened }: Props) {
  const { view, plan, edit } = state;
  if (!view || !plan) return state.failure ? <p role="alert" className="text-sm text-destructive">{state.failure}</p> : null;
  const { editable } = board;
  const edits = planEditHandlers(edit, set.tasks.map((task) => task.id));
  const opened = async () => {
    await state.refresh();
    await onOpened?.();
  };
  return (
    <section aria-label={PLAN_HEADING} className="min-w-0 space-y-4">
      <PlanHeader count={plan.items.length} />
      {view.stale ? <p role="status" className="rounded-xl border border-clarify/40 bg-clarify-wash px-4 py-3 text-sm text-clarify-ink">{STALE_NOTICE}</p> : null}
      {view.folderChange ? <PlanFolderChange change={view.folderChange} canEdit={editable} busy={state.saving} onAdopt={() => void state.adopt()} /> : null}
      {editable ? <PlanShortcuts agents={view.agents} initialChoice={newItemChoice(plan)} rebuilt={plan.items.filter((item) => !item.started).length} edits={edits} /> : null}
      {editable ? unavailableReasons(view.agents).map((reason) => <p key={reason} className="text-xs text-ink-3">{reason}</p>) : null}
      {plan.items.length === 0 ? <p className="text-sm text-ink-2">{editable ? NO_SESSIONS_TEXT : NO_SESSIONS_READER_TEXT}</p> : null}
      <PlanSessionList view={view} plan={plan} tasks={set.tasks} detail={detail} board={board} canStart={editable && !state.dirty} edits={edits} onOpened={opened} />
      {editable ? <NewSessionZone board={board} onAdd={edits.addSession} /> : null}
    </section>
  );
}
