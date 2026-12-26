import { emptySessionMessage } from "../plan-run/planRunCopy";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import { buildPlanView, type PlanView } from "../tasks-set/planView";
import type { StoredPlan } from "../tasks-set/planTypes";
import type { TaskSet } from "../tasks-set/taskSetTypes";

const FOLDER_CHANGED_MESSAGE = "A pasta das tarefas mudou. Revise o plano.";

export function automationPlanProblem(set: TaskSet | null, plan: StoredPlan | null): string | null {
  if (!set || set.problem !== null || set.tasks.length === 0) return taskErrorMessage("task_set_unavailable");
  const open = set.tasks.filter((task) => task.status !== "completed");
  if (open.length === 0) return null;
  const view = buildPlanView({ plan, set, canEdit: false, agents: [] });
  if (view.folderChange) return FOLDER_CHANGED_MESSAGE;
  return missingTasksProblem(view, open) ?? emptySessionProblem(view);
}

function missingTasksProblem(view: PlanView, open: TaskSet["tasks"]) {
  const assigned = new Set(view.items.flatMap((item) => item.taskIds));
  const missing = open.filter((task) => !assigned.has(task.id)).map((task) => task.number);
  return missing.length > 0 ? `Distribua todas as tarefas nas sessões do plano. Falta: ${missing.join(", ")}.` : null;
}

function emptySessionProblem(view: PlanView) {
  const index = view.items.findIndex((item) => item.state === "empty");
  return index >= 0 ? emptySessionMessage(index + 1) : null;
}
