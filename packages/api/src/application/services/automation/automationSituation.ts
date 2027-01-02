import type { MapSituationSource } from "../map-reconciliation/mapReconciliationReader";
import type { AutomationSituationDao, AutomationSituationSnapshot } from "../../database/dao/automationSituationDao";
import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import type { TaskSet } from "../tasks-set/taskSetTypes";
import type { WorkCodeService } from "../worktrees/workCodeService";
import type { AutomationSituation } from "./automationSituationTypes";
import type { StoredPlan } from "../tasks-set/planTypes";
import { automationPlanProblem } from "./automationPlanProblem";

export class AutomationSituationReader {
  constructor(private readonly situations: AutomationSituationDao, private readonly code: Pick<WorkCodeService, "current">, private readonly taskSets: Pick<TaskSetLoader, "load">, private readonly maps?: MapSituationSource) {}

  async read(input: { taskId: string; projectId: string }): Promise<AutomationSituation> {
    const snapshot = await this.situations.read(input);
    const set = snapshot.route === "plan" ? await this.taskSets.load(input.taskId) : null;
    const readable = set !== null && set.problem === null;
    const { plan, ...rows } = snapshot;
    const execution = readable ? planProgress(rows.execution, set!, plan ?? null) : rows.execution;
    return { ...rows, execution, tasksReadable: rows.route !== "plan" || readable, regression: await this.regression(input, rows.regression), mapReconciliation: await this.maps?.situation(input) };
  }

  private async regression(input: { taskId: string; projectId: string }, cycle: AutomationSituationSnapshot["regression"]) {
    if (!cycle) return null;
    if (cycle.state !== "approved" && cycle.state !== "accepted") return regressionView(cycle, "current");
    const tree = cycle.codeTree ? await this.code.current(input) : null;
    const code = !tree || !cycle.codeTree ? "unknown" : tree === cycle.codeTree ? "current" : "changed";
    return regressionView(cycle, code);
  }
}

function planProgress(execution: AutomationSituation["execution"], set: TaskSet, plan: StoredPlan | null) {
  const tasksComplete = set.tasks.length > 0 && set.tasks.every((task) => task.status === "completed");
  if (tasksComplete || execution.state !== "completed") return { ...execution, tasksComplete };
  return { ...execution, tasksComplete, planProblem: automationPlanProblem(set, plan) };
}

function regressionView(cycle: NonNullable<AutomationSituationSnapshot["regression"]>, code: "current" | "changed" | "unknown") {
  const { codeTree: ignored, ...regression } = cycle;
  void ignored;
  return { ...regression, code };
}
