import type { EditableItem, EditablePlan, MoveTarget } from "./planContract";
import { emptySession, newItemChoice, nextKey } from "./planEditorModel";

function movableTasks(plan: EditablePlan, taskIds: string[]) {
  const locked = new Set(plan.items.filter((item) => item.started).flatMap((item) => item.taskIds));
  return [...new Set(taskIds)].filter((taskId) => !locked.has(taskId)).sort();
}

function without(items: EditableItem[], taskIds: string[]) {
  const moving = new Set(taskIds);
  return items.map((item) => (item.started ? item : { ...item, taskIds: item.taskIds.filter((taskId) => !moving.has(taskId)) }));
}

function alreadyThere(plan: EditablePlan, taskIds: string[], target: MoveTarget) {
  if (target.kind === "new") return false;
  if (target.kind === "none") return !plan.items.some((item) => item.taskIds.some((taskId) => taskIds.includes(taskId)));
  const destination = plan.items.find((item) => item.key === target.key);
  return taskIds.every((taskId) => destination?.taskIds.includes(taskId));
}

export function moveTasks(plan: EditablePlan, taskIds: string[], target: MoveTarget): EditablePlan {
  const moving = movableTasks(plan, taskIds);
  if (moving.length === 0 || alreadyThere(plan, moving, target)) return plan;
  const rest = without(plan.items, moving);
  if (target.kind === "none") return { ...plan, items: rest };
  if (target.kind === "new") return { ...plan, items: [...rest, emptySession(nextKey(plan), moving, newItemChoice(plan))] };
  const destination = plan.items.find((item) => item.key === target.key);
  if (!destination || destination.started) return plan;
  return { ...plan, items: rest.map((item) => (item.key === target.key ? { ...item, taskIds: [...item.taskIds, ...moving].sort() } : item)) };
}
