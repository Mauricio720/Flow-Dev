"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DROP_OVER, useDropTarget } from "../hooks/useDropTarget";
import type { PlanBoard } from "../hooks/usePlanBoard";
import type { TaskSetData } from "../taskSetContract";
import { OVERVIEW_LABEL, TASK_SET_HEADING } from "../taskSetCopy";
import { TaskFilterSwitch } from "./TaskFilterSwitch";
import { TaskList } from "./TaskList";
import { TaskMoveBar } from "./TaskMoveBar";

type Props = { set: TaskSetData; board: PlanBoard; onOpen: (artifactId: string) => void };

const STICKY_FRAME = "lg:sticky lg:top-[calc(var(--stage-fixed-height,0px)+0.5rem)] lg:max-h-[max(20rem,calc(100dvh-var(--stage-fixed-height,0px)-6rem))]";

export function TaskPanel({ set, board, onOpen }: Props) {
  const drop = useDropTarget({ enabled: board.editable, accepts: ["assigned"], onDrop: (payload) => (payload.kind === "tasks" ? board.move(payload.taskIds, { kind: "none" }) : undefined) });
  return (
    <section aria-label={TASK_SET_HEADING} {...drop.props} className={cn("flex min-w-0 flex-col rounded-xl border border-line bg-raised", STICKY_FRAME, drop.over && DROP_OVER)}>
      <header className="space-y-3 border-b border-line px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-ink">{TASK_SET_HEADING}</h2>
            <p className="font-mono text-xs text-ink-3 [overflow-wrap:anywhere]">{set.folder}</p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={() => onOpen(set.manifestArtifactId)}>{OVERVIEW_LABEL}</Button>
        </div>
        {board.plan ? <TaskFilterSwitch board={board} total={set.tasks.length} /> : null}
      </header>
      <TaskList board={board} onOpen={onOpen} />
      <TaskMoveBar board={board} />
    </section>
  );
}
