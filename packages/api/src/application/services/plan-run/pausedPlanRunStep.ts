import type { PlanRunDao, PlanRunRecord } from "../../database/dao/planRunDao";
import type { PlanRunWorkerDao } from "../../database/dao/planRunWorkerDao";
import type { TickStep } from "../terminal/sessionTickStep";
import type { PlanLog } from "../tasks-set/planLog";
import { buildPlanView } from "../tasks-set/planView";
import type { PlanItemView } from "../tasks-set/planView";
import type { PlanRunCompleter } from "./planRunCompleter";
import type { PlanRunGuards } from "./planRunGuards";

export type PausedPlanRunStepDeps = { worker: Pick<PlanRunWorkerDao, "listPausedForHost" | "agentWorking">; guards: Pick<PlanRunGuards, "inspect">; completer: Pick<PlanRunCompleter, "complete">; runs: Pick<PlanRunDao, "transition">; log: Pick<PlanLog, "runResumed">; hostId: string };

const DONE_ITEM = "done";
const RUNNING = "running" as const;

export class PausedPlanRunStep implements TickStep {
  readonly name = "paused_plan_run";

  constructor(private readonly deps: PausedPlanRunStepDeps) {}

  async run() {
    const runs = await this.deps.worker.listPausedForHost(this.deps.hostId);
    for (const run of runs) await this.settle(run);
  }

  private async settle(run: PlanRunRecord) {
    const items = await this.itemsOf(run);
    if (!items || items.length === 0) return;
    if (items.every((item) => item.state === DONE_ITEM)) return this.deps.completer.complete(run);
    if (currentItemFinished(run, items)) await this.resume(run);
  }

  private async itemsOf(run: PlanRunRecord) {
    if (await this.deps.worker.agentWorking(run.taskId)) return null;
    const guarded = await this.deps.guards.inspect(run);
    if (!guarded) return null;
    return buildPlanView({ plan: guarded.plan, set: guarded.set, canEdit: false, agents: [] }).items;
  }

  private async resume(run: PlanRunRecord) {
    const resumeCount = run.resumeCount + 1;
    const next = { state: RUNNING, pausedBy: null, pauseReason: null, pauseCode: null, currentItemId: null, currentSessionId: null, resumeCount };
    const resumed = await this.deps.runs.transition({ runId: run.id, revision: run.revision, next });
    if (resumed) this.deps.log.runResumed({ taskId: run.taskId, runId: run.id, resumeCount });
  }
}

function currentItemFinished(run: PlanRunRecord, items: PlanItemView[]) {
  if (run.pausedBy !== null || run.currentItemId === null) return false;
  return items.find((item) => item.id === run.currentItemId)?.state === DONE_ITEM;
}
