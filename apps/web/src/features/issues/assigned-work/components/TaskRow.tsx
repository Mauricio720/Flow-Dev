import type { DragEventHandler } from "react";
import { GripIcon } from "@/components/icons";
import { taskLabelTone } from "@/components/tasks/taskLabelTone";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { placeText, selectTaskLabel } from "../planBoardCopy";
import type { TimelineState } from "../planningModel";
import type { TaskPlace } from "../planSelectionModel";
import type { TaskItem, TaskStatus } from "../taskSetContract";
import { TASK_STATUS_LABEL, miniText } from "../taskSetCopy";
import { dependencyText, taskRowLabel, taskTitle } from "../taskSetModel";
import { Stop } from "./PlanningTimeline";

const ROW_BODY = "flex min-w-0 flex-1 gap-3 rounded-md px-2 py-2.5 text-left";
const STATUS_STOP: Record<TaskStatus, TimelineState> = { pending: "pending", in_progress: "current", completed: "done", unknown: "pending" };
const STATUS_INK: Record<TaskStatus, string> = { pending: "text-ink-2", in_progress: "text-ink", completed: "text-state-ok-ink", unknown: "text-ink-3" };

export type TaskPick = { checked: boolean; locked: boolean; onToggle: () => void; onDragStart: DragEventHandler };
type Props = { task: TaskItem; place: TaskPlace | null; pick: TaskPick | null; onOpen: (artifactId: string) => void };

function TaskFacts({ task }: { task: TaskItem }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
      <span className={cn("flex items-center gap-1.5 font-medium", STATUS_INK[task.status])}><Stop state={STATUS_STOP[task.status]} />{TASK_STATUS_LABEL[task.status]}</span>
      {task.type ? <Badge variant="label" className={taskLabelTone(task.type)}>{task.type}</Badge> : null}
      {task.dependsOn.length > 0 ? <span className="tabular-nums">{dependencyText(task)}</span> : null}
      <span className="tabular-nums">{miniText(task.miniDone, task.miniTotal)}</span>
    </span>
  );
}

function TaskBody({ task, tagged }: { task: TaskItem; tagged: boolean }) {
  return (
    <>
      <span className="pt-0.5 font-mono text-[13px] tabular-nums text-ink-3">{task.number}</span>
      <span className="min-w-0 flex-1 text-sm font-medium text-ink [overflow-wrap:anywhere]"><span className={cn("block", tagged && "pr-36")}>{taskTitle(task)}</span><TaskFacts task={task} /></span>
    </>
  );
}

function PlaceTag({ id, place }: { id: string; place: TaskPlace }) {
  const tone = place.kind === "none" ? "border-state-attention/50 bg-state-attention-wash text-state-attention-ink" : "border-line bg-surface text-ink-2";
  return <span id={id} className={cn("pointer-events-none absolute top-2.5 right-3 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums", tone)}>{placeText(place)}</span>;
}

export function TaskRow({ task, place, pick, onOpen }: Props) {
  const { artifactId } = task;
  const placeId = `task-place-${task.id}`;
  const draggable = pick !== null && !pick.locked;
  return (
    <li draggable={draggable} onDragStart={draggable ? pick.onDragStart : undefined} className={cn("relative flex items-start gap-1 px-3 transition-colors duration-200 ease-out-expo", pick?.checked ? "bg-project-wash" : "hover:bg-ink/4", draggable && "cursor-grab active:cursor-grabbing")}>
      {pick ? <GripIcon className={cn("mt-3.5 shrink-0 text-ink-3 pointer-coarse:hidden", pick.locked && "invisible")} /> : null}
      {pick ? <label className="-my-px flex shrink-0 self-stretch px-2 pt-3.5"><input type="checkbox" checked={pick.checked} disabled={pick.locked} aria-label={selectTaskLabel(task.number, taskTitle(task))} aria-describedby={placeId} onChange={pick.onToggle} className="size-4 accent-primary disabled:opacity-40" /></label> : null}
      {artifactId === null ? <div className={cn(ROW_BODY, "opacity-80")}><TaskBody task={task} tagged={place !== null} /></div> : <button type="button" aria-label={taskRowLabel(task)} aria-haspopup="dialog" onClick={() => onOpen(artifactId)} className={cn(ROW_BODY, "cursor-pointer")}><TaskBody task={task} tagged={place !== null} /></button>}
      {place ? <PlaceTag id={placeId} place={place} /> : null}
    </li>
  );
}
