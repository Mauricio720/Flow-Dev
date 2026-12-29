import { cn } from "@/lib/utils";
import type { PlanBoard } from "../hooks/usePlanBoard";
import { FILTER_ALL, FILTER_LABEL, FILTER_LOOSE } from "../planBoardCopy";

type Props = { board: PlanBoard; total: number };

const OPTION = "flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors duration-200 ease-out-expo";

export function TaskFilterSwitch({ board, total }: Props) {
  const options = [{ id: "all", label: FILTER_ALL, count: total }, { id: "loose", label: FILTER_LOOSE, count: board.looseCount }] as const;
  return (
    <div role="group" aria-label={FILTER_LABEL} className="flex gap-1 rounded-lg bg-ink/5 p-1">
      {options.map(({ id, label, count }) => (
        <button key={id} type="button" aria-pressed={board.filter === id} onClick={() => board.pickFilter(id)} className={cn(OPTION, board.filter === id ? "bg-raised text-ink" : "text-ink-2 hover:text-ink")}>
          {label} <span className="text-xs tabular-nums text-ink-3">{count}</span>
        </button>
      ))}
    </div>
  );
}
