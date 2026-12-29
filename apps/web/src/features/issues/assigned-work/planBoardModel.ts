import { movedOutText, movedToSessionText } from "./planBoardCopy";
import type { EditablePlan, MoveTarget } from "./planContract";
import { placeOf } from "./planSelectionModel";
import type { TaskItem } from "./taskSetContract";

export type TaskFilter = "all" | "loose";

export function looseTasks(tasks: TaskItem[], plan: EditablePlan) {
  return tasks.filter((task) => placeOf(plan, task.id).kind === "none");
}

export function isLocked(plan: EditablePlan, taskId: string) {
  const place = placeOf(plan, taskId);
  return place.kind === "item" && place.started;
}

export function movedText(plan: EditablePlan, count: number, target: MoveTarget) {
  if (target.kind === "none") return movedOutText(count);
  const position = target.kind === "new" ? plan.items.length : plan.items.findIndex((item) => item.key === target.key);
  return movedToSessionText(count, position + 1);
}
