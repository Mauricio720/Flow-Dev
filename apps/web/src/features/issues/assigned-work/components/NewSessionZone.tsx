"use client";

import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DROP_OVER, useDropTarget } from "../hooks/useDropTarget";
import type { PlanBoard } from "../hooks/usePlanBoard";
import { NEW_SESSION_HINT, NEW_SESSION_LABEL } from "../planCopy";

export function NewSessionZone({ board, onAdd }: { board: PlanBoard; onAdd: () => void }) {
  const drop = useDropTarget({ enabled: true, accepts: ["tasks"], onDrop: (payload) => (payload.kind === "tasks" ? board.move(payload.taskIds, { kind: "new" }) : undefined) });
  return (
    <div {...drop.props} className={cn("flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-ink-3/50 px-4 py-4", drop.over && DROP_OVER)}>
      <Button type="button" size="sm" variant="secondary" onClick={onAdd}><PlusIcon />{NEW_SESSION_LABEL}</Button>
      <span className="text-sm text-ink-2 pointer-coarse:hidden">{NEW_SESSION_HINT}</span>
    </div>
  );
}
