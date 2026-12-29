import { GripIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PlanBoard } from "../hooks/usePlanBoard";
import { REMOVE_FROM_SESSION_LABEL } from "../planCopy";
import { writeDrag } from "../planDragData";
import type { TaskItem } from "../taskSetContract";

type Props = { taskId: string; tasks: TaskItem[]; editable: boolean; board: PlanBoard };

export function PlanTaskRow({ taskId, tasks, editable, board }: Props) {
  const task = tasks.find((candidate) => candidate.id === taskId);
  const number = task?.number ?? taskId;
  return (
    <li draggable={editable} onDragStart={editable ? (event) => writeDrag(event, { kind: "tasks", taskIds: board.dragged(taskId), fromSession: true }) : undefined} className={cn("flex min-h-10 items-center gap-2 px-3 py-1 text-sm", editable && "cursor-grab active:cursor-grabbing")}>
      {editable ? <GripIcon className="shrink-0 text-ink-3 pointer-coarse:hidden" /> : null}
      <span className="flex min-w-0 flex-1 items-baseline gap-3">
        <span className="font-mono text-[13px] tabular-nums text-ink-3">{number}</span>
        <span className="min-w-0 text-ink [overflow-wrap:anywhere]">{task?.title ?? taskId}</span>
      </span>
      {editable ? <Button type="button" size="icon-sm" variant="danger-ghost" aria-label={REMOVE_FROM_SESSION_LABEL} title={REMOVE_FROM_SESSION_LABEL} onClick={() => board.move([taskId], { kind: "none" })}><XIcon /></Button> : null}
    </li>
  );
}
