"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon, GripIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DROP_OVER, useDropTarget } from "../hooks/useDropTarget";
import type { PlanBoard } from "../hooks/usePlanBoard";
import type { EditableItem } from "../planContract";
import { EMPTY_SESSION_TEXT, SESSION_OPTIONS_LABEL, STARTED_NOTE, sessionOptionsLabel, sessionTitle } from "../planCopy";
import { writeDrag, type DragPayload } from "../planDragData";
import type { PlanEditHandlers } from "../planEditHandlers";
import type { TaskItem } from "../taskSetContract";
import type { AgentOption } from "../terminalContract";
import { PlanSessionChoice } from "./PlanSessionChoice";
import { PlanTaskRow } from "./PlanTaskRow";
import { SessionAccountLabel } from "./SessionAccountLabel";

type Props = { position: number; item: EditableItem; tasks: TaskItem[]; agents: AgentOption[]; board: PlanBoard; edits: PlanEditHandlers; options: ReactNode; conditions: ReactNode; children?: ReactNode };
type HeaderProps = { position: number; item: EditableItem; editable: boolean; options: ReactNode };

function CardHeader({ position, item, editable, options }: HeaderProps) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex min-h-9 items-center gap-2">
        {editable ? <GripIcon className="shrink-0 text-ink-3 pointer-coarse:hidden" /> : null}
        <h3 className="min-w-0 flex-1 text-[15px] font-semibold text-ink">{sessionTitle(position)}{item.started ? ` · ${STARTED_NOTE}` : ""}</h3>
        {editable ? <Button type="button" size="sm" variant="ghost" aria-label={sessionOptionsLabel(position)} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>{SESSION_OPTIONS_LABEL}<ChevronDownIcon className={cn("transition-transform duration-200 ease-out-expo", open && "rotate-180")} /></Button> : null}
      </div>
      {editable ? <div id={panelId} hidden={!open} className="space-y-3 border-y border-line py-3">{options}</div> : null}
    </>
  );
}

function CardTasks({ item, tasks, editable, board }: { item: EditableItem; tasks: TaskItem[]; editable: boolean; board: PlanBoard }) {
  if (item.taskIds.length === 0 && !item.started) return <p className="text-sm text-ink-2">{EMPTY_SESSION_TEXT}</p>;
  return <ul className="divide-y divide-line rounded-md border border-line bg-raised">{item.taskIds.map((taskId) => <PlanTaskRow key={taskId} taskId={taskId} tasks={tasks} editable={editable} board={board} />)}</ul>;
}

export function PlanSessionCard({ position, item, tasks, agents, board, edits, options, conditions, children }: Props) {
  const editable = board.editable && !item.started;
  const receive = (payload: DragPayload) => (payload.kind === "tasks" ? board.move(payload.taskIds, { kind: "item", key: item.key }) : edits.moveSession(payload.key, position));
  const drop = useDropTarget({ enabled: editable, accepts: ["tasks", "session"], onDrop: receive });
  return (
    <li aria-label={sessionTitle(position)} draggable={editable} onDragStart={editable ? (event) => writeDrag(event, { kind: "session", key: item.key }) : undefined} {...drop.props} className={cn("overflow-hidden rounded-xl border border-line bg-raised", drop.over && DROP_OVER)}>
      <div className="space-y-3 p-4">
        <CardHeader position={position} item={item} editable={editable} options={options} />
        <PlanSessionChoice position={position} agents={agents} value={item.choice} editable={editable} onChange={(choice) => edits.choose(item.key, choice)} />
        <SessionAccountLabel agent={item.choice.agent} />
        {conditions}
        <CardTasks item={item} tasks={tasks} editable={editable} board={board} />
      </div>
      {children}
    </li>
  );
}
