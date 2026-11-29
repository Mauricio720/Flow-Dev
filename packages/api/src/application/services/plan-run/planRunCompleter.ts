import type { PlanRunDao, PlanRunRecord } from "../../database/dao/planRunDao";
import type { PlanRunWorkerDao } from "../../database/dao/planRunWorkerDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { PlanLog } from "../tasks-set/planLog";

export type PlanRunCompleterDeps = { worker: Pick<PlanRunWorkerDao, "openItemSessionIds">; runs: Pick<PlanRunDao, "transition">; controls: Pick<SessionControlDao, "requestEnd">; now: () => Date; log: PlanLog };

export class PlanRunCompleter {
  constructor(private readonly deps: PlanRunCompleterDeps) {}

  async complete(run: PlanRunRecord) {
    const completed = await this.deps.runs.transition({ runId: run.id, revision: run.revision, next: { state: "completed", currentItemId: null, currentSessionId: null, pausedBy: null, pauseReason: null } });
    if (!completed) return;
    this.deps.log.runCompleted({ taskId: run.taskId, runId: run.id });
    await this.endItemSessions(run.taskId);
  }

  private async endItemSessions(taskId: string) {
    const at = this.deps.now();
    const sessionIds = await this.deps.worker.openItemSessionIds(taskId);
    for (const sessionId of sessionIds) await this.deps.controls.requestEnd(sessionId, at);
  }
}
