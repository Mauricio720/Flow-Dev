"use client";

import { cn } from "@/lib/utils";
import type { TaskDetail } from "../contract";
import type { ExecutionPlanState } from "../hooks/useExecutionPlan";
import { usePlanBoard } from "../hooks/usePlanBoard";
import type { TaskSetData } from "../taskSetContract";
import { ExecutionPlanEditor } from "./ExecutionPlanEditor";
import { TaskPanel } from "./TaskPanel";

export type PlanSource = { state: ExecutionPlanState; reader: boolean; onOpened?: () => Promise<void> | void };
type Props = { detail: TaskDetail; set: TaskSetData; plan?: PlanSource; onOpen: (artifactId: string) => void };

export function TasksWorkspace({ detail, set, plan, onOpen }: Props) {
  const board = usePlanBoard({ tasks: set.tasks, state: plan?.state, reader: plan?.reader ?? true });
  return (
    <div className={cn("grid items-start gap-6", plan && "lg:grid-cols-2")}>
      <TaskPanel set={set} board={board} onOpen={onOpen} />
      {plan ? <ExecutionPlanEditor detail={detail} set={set} board={board} state={plan.state} onOpened={plan.onOpened} /> : null}
    </div>
  );
}
