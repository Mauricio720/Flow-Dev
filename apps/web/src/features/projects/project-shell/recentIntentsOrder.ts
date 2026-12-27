import type { TaskStatus, TaskSummary } from "@/lib/tasks/contract";

const ACTION_STATUSES: TaskStatus[] = ["awaiting_clarification", "draft_ready", "generation_failed"];

const asksForAction = (task: TaskSummary) => ACTION_STATUSES.includes(task.status);

export function actionFirst(tasks: TaskSummary[]) {
  return [...tasks.filter(asksForAction), ...tasks.filter((task) => !asksForAction(task))];
}
