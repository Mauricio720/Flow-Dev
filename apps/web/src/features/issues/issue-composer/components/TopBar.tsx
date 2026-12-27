import type { ReactNode } from "react";
import { GridIcon } from "@/components/icons";
import { TASK_STATUS_INK, TASK_STATUS_LABEL, TASK_STATUS_NODE } from "@/components/tasks/taskStatus";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TaskStatus } from "../contract";

type Props = { title: string; status: TaskStatus | null; grid: boolean; onToggleGrid: () => void; rail: ReactNode; sources: ReactNode };

function StatusMark({ status }: { status: TaskStatus }) {
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5 text-xs font-medium", TASK_STATUS_INK[status])}>
      <span aria-hidden="true" className={cn("size-2.5", TASK_STATUS_NODE[status])} />
      {TASK_STATUS_LABEL[status]}
    </span>
  );
}

export function TopBar({ title, status, grid, onToggleGrid, rail, sources }: Props) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-ground px-3 sm:px-4">
      {rail}
      <p className="min-w-0 truncate text-sm font-medium text-ink" title={title}>{title}</p>
      {status && <StatusMark status={status} />}
      <div className="ml-auto flex items-center gap-1">
        {sources}
        <Button type="button" variant="ghost" size="sm" onClick={onToggleGrid} aria-pressed={grid} title="Mostrar a grade do trilho" className={grid ? "bg-ink/[0.07] text-ink" : undefined}>
          <GridIcon />
          <span className="hidden sm:inline">Grade</span>
        </Button>
      </div>
    </div>
  );
}
