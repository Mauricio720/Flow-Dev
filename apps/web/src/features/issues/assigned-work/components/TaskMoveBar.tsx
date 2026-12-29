"use client";

import { ChevronDownIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useReturnFocus } from "../hooks/useReturnFocus";
import type { PlanBoard } from "../hooks/usePlanBoard";
import { MOVE_BAR_LABEL, MOVE_TO_LABEL, SELECT_ALL_LABEL, SELECT_HINT, TO_NO_SESSION, selectedText, tasksText } from "../planBoardCopy";
import type { EditablePlan, MoveTarget } from "../planContract";
import { NEW_SESSION_LABEL, sessionTitle } from "../planCopy";

type DestinationsProps = { plan: EditablePlan; onPick: (target: MoveTarget) => void };

function Destinations({ plan, onPick }: DestinationsProps) {
  const open = plan.items.map((item, index) => ({ item, position: index + 1 })).filter(({ item }) => !item.started);
  return (
    <>
      {open.map(({ item, position }) => <DropdownMenuItem key={item.key} onSelect={() => onPick({ kind: "item", key: item.key })}>{sessionTitle(position)}<span className="text-xs tabular-nums text-ink-3">{tasksText(item.taskIds.length)}</span></DropdownMenuItem>)}
      <DropdownMenuItem onSelect={() => onPick({ kind: "new" })}>{NEW_SESSION_LABEL}</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => onPick({ kind: "none" })}>{TO_NO_SESSION}</DropdownMenuItem>
    </>
  );
}

export function TaskMoveBar({ board }: { board: PlanBoard }) {
  const { target, redirect, onCloseAutoFocus } = useReturnFocus();
  const { plan, selected, selectable, message } = board;
  if (!plan || !board.editable) return null;
  const pick = (destination: MoveTarget) => {
    redirect();
    board.move(selected, destination);
  };
  return (
    <div role="group" aria-label={MOVE_BAR_LABEL} className="sticky bottom-0 z-10 flex items-center gap-3 rounded-b-xl border-t border-line bg-raised px-3 py-2.5">
      <input ref={target} type="checkbox" aria-label={SELECT_ALL_LABEL} title={SELECT_ALL_LABEL} checked={selected.length > 0 && selected.length === selectable.length} aria-disabled={selectable.length === 0} onChange={board.toggleAll} className="ml-1 size-4 shrink-0 accent-primary" />
      <p role="status" className="min-w-0 flex-1 text-sm text-ink-2 tabular-nums">{selected.length > 0 ? selectedText(selected.length) : (message ?? SELECT_HINT)}</p>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild><Button type="button" size="sm" disabled={selected.length === 0}>{MOVE_TO_LABEL}<ChevronDownIcon /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" onCloseAutoFocus={onCloseAutoFocus}><Destinations plan={plan} onPick={pick} /></DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
