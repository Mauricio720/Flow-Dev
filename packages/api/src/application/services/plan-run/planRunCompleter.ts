import type { PlanRunDao, PlanRunRecord } from "../../database/dao/planRunDao";
import type { PlanRunWorkerDao } from "../../database/dao/planRunWorkerDao";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import type { PlanLog } from "../tasks-set/planLog";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

export type PlanRunCompleterDeps = { worker: Pick<PlanRunWorkerDao, "openItemSessionIds">; runs: Pick<PlanRunDao, "transition">; controls: Pick<SessionControlDao, "requestEnd">; now: () => Date; log: PlanLog; notifications?: WorkNotificationRecorder };

export class PlanRunCompleter {
  constructor(private readonly deps: PlanRunCompleterDeps) {}

  async complete(run: PlanRunRecord) {
    const completed = await this.deps.runs.transition({ runId: run.id, revision: run.revision, next: { state: "completed", currentItemId: null, currentSessionId: null, pausedBy: null, pauseReason: null, pauseCode: null } });
    if (!completed) return;
    this.deps.log.runCompleted({ taskId: run.taskId, runId: run.id });
    await this.deps.notifications?.record({ code: "EV-08", projectId: run.projectId, taskId: run.taskId, occurrence: run.id, refs: { planRunId: run.id } });
    await this.endItemSessions(run.taskId);
  }

  async endItemSessions(taskId: string, itemIds?: string[]) {
    const at = this.deps.now();
    const sessionIds = await this.deps.worker.openItemSessionIds(taskId, itemIds);
    for (const sessionId of sessionIds) await this.deps.controls.requestEnd(sessionId, at);
  }
}
