import type { PlanRunDao, PlanRunRecord } from "../../database/dao/planRunDao";
import type { PlanLog } from "../tasks-set/planLog";
import type { PlanRunPauseCode } from "./planRunSelection";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

export type PlanRunPause = { code: PlanRunPauseCode; reason: string; itemId: string | null };
export type PlanRunPauserDeps = { runs: Pick<PlanRunDao, "transition">; log: PlanLog; notifications?: WorkNotificationRecorder };

export class PlanRunPauser {
  constructor(private readonly deps: PlanRunPauserDeps) {}

  async pause(run: PlanRunRecord, pause: PlanRunPause) {
    const paused = await this.deps.runs.transition({ runId: run.id, revision: run.revision, next: { state: "paused", pauseReason: pause.reason, pauseCode: pause.code, pausedBy: null } });
    if (!paused) return paused;
    this.deps.log.runPaused({ taskId: run.taskId, runId: run.id, reason: pause.code, item: pause.itemId });
    await this.deps.notifications?.record({ code: "EV-14", projectId: run.projectId, taskId: run.taskId, occurrence: `${run.id}:${paused.revision}`, refs: { planRunId: run.id }, detail: { kind: "text", text: pause.reason } });
    return paused;
  }
}
