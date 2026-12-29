"use client";

import { useState } from "react";
import type { MoveTarget } from "../planContract";
import { isLocked, looseTasks, movedText, type TaskFilter } from "../planBoardModel";
import { moveTasks } from "../planMoveModel";
import type { TaskItem } from "../taskSetContract";
import type { ExecutionPlanState } from "./useExecutionPlan";
import { useTaskPicks } from "./useTaskPicks";

type Input = { tasks: TaskItem[]; state: ExecutionPlanState | undefined; reader: boolean };

export function usePlanBoard({ tasks, state, reader }: Input) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [message, setMessage] = useState<string | null>(null);
  const plan = state?.plan ?? null;
  const editable = plan !== null && Boolean(state?.view?.canEdit) && !reader;
  const loose = plan ? looseTasks(tasks, plan) : [];
  const visible = plan && filter === "loose" ? loose : tasks;
  const selectable = plan && editable ? visible.filter((task) => !isLocked(plan, task.id)).map((task) => task.id) : [];
  const picks = useTaskPicks(selectable);
  const move = (taskIds: string[], target: MoveTarget) => {
    if (!plan || !state) return;
    picks.clear();
    if (moveTasks(plan, taskIds, target) === plan) return;
    state.edit((current) => moveTasks(current, taskIds, target));
    setMessage(movedText(plan, taskIds.length, target));
  };
  const pickFilter = (next: TaskFilter) => {
    setFilter(next);
    picks.clear();
  };
  return { ...picks, plan, editable, filter, pickFilter, visible, looseCount: loose.length, selectable, move, message: state?.dirty ? message : null };
}

export type PlanBoard = ReturnType<typeof usePlanBoard>;
