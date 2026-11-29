import type { PlanRunRecord } from "../../database/dao/planRunDao";
import type { PlanRunWorkerDao } from "../../database/dao/planRunWorkerDao";
import type { TickStep } from "../terminal/sessionTickStep";
import { buildPlanView } from "../tasks-set/planView";
import type { PlanRunCompleter } from "./planRunCompleter";
import type { PlanRunGuards } from "./planRunGuards";

export type PausedPlanRunStepDeps = { worker: Pick<PlanRunWorkerDao, "listPausedForHost" | "agentWorking">; guards: Pick<PlanRunGuards, "inspect">; completer: Pick<PlanRunCompleter, "complete">; hostId: string };

const DONE_ITEM = "done";

export class PausedPlanRunStep implements TickStep {
  readonly name = "paused_plan_run";

  constructor(private readonly deps: PausedPlanRunStepDeps) {}

  async run() {
    const runs = await this.deps.worker.listPausedForHost(this.deps.hostId);
    for (const run of runs) if (await this.finished(run)) await this.deps.completer.complete(run);
  }

  private async finished(run: PlanRunRecord) {
    if (await this.deps.worker.agentWorking(run.taskId)) return false;
    const guarded = await this.deps.guards.inspect(run);
    if (!guarded) return false;
    const items = buildPlanView({ plan: guarded.plan, set: guarded.set, canEdit: false, agents: [] }).items;
    return items.length > 0 && items.every((item) => item.state === DONE_ITEM);
  }
}
