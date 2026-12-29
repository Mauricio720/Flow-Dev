import type { EditablePlan } from "./planContract";

export type TaskPlace = { kind: "none" } | { kind: "item"; key: string; position: number; started: boolean };

const NO_PLACE: TaskPlace = { kind: "none" };

export function placeOf(plan: EditablePlan, taskId: string): TaskPlace {
  const index = plan.items.findIndex((item) => item.taskIds.includes(taskId));
  const holder = plan.items[index];
  if (!holder) return NO_PLACE;
  return { kind: "item", key: holder.key, position: index + 1, started: holder.started };
}
