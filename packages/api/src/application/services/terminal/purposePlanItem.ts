import type { ExecutionPlanDao } from "../../database/dao/executionPlanDao";
import { TaskError } from "../tasks/taskErrors";
import { itemReadiness, remainingTasks } from "../tasks-set/planReadiness";
import type { ItemReadiness } from "../tasks-set/planReadiness";
import { planFolderChanged, reconcilePlan } from "../tasks-set/planReconciliation";
import type { PlanItemState, StoredPlanItem } from "../tasks-set/planTypes";
import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import type { TaskSet } from "../tasks-set/taskSetTypes";
import { buildExecutionPrompt } from "./taskPlanPrompts";
import { CONTINUATION_NOTE } from "./terminalPromptCopy";

const UNSTARTABLE_STATES: ReadonlySet<PlanItemState> = new Set(["running", "done", "empty"]);

export type LoadedItem = { item: StoredPlanItem; set: TaskSet; readiness: ItemReadiness };
type ItemSources = { plans: Pick<ExecutionPlanDao, "find">; loader: Pick<TaskSetLoader, "load"> };

export async function loadItem(sources: ItemSources, input: { taskId: string; planItemId: string }): Promise<LoadedItem> {
  const [plan, set] = await Promise.all([sources.plans.find(input.taskId), sources.loader.load(input.taskId)]);
  if (!set || set.problem !== null) throw new TaskError("task_set_unavailable");
  if (plan && planFolderChanged(plan, set)) throw new TaskError("plan_item_not_ready");
  const items = plan ? reconcilePlan(plan, set).items : [];
  const item = items.find((candidate) => candidate.id === input.planItemId);
  if (!item) throw new TaskError("plan_item_not_ready");
  return { item, set, readiness: itemReadiness(item, { set, items }) };
}

export function requireStartable({ readiness }: LoadedItem) {
  if (UNSTARTABLE_STATES.has(readiness.state)) throw new TaskError("plan_item_not_ready");
}

export function executionPromptOf({ item, set }: LoadedItem) {
  const paths = remainingTasks(item, set).flatMap((taskId) => set.tasks.find((task) => task.id === taskId)?.path ?? []);
  const prompt = buildExecutionPrompt({ folder: set.folder, taskPaths: paths });
  return item.latestSession ? `${prompt} ${CONTINUATION_NOTE}` : prompt;
}
