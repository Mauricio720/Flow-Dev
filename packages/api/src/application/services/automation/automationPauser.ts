import type { AutomationDao, AutomationRecord } from "../../database/dao/automationDao";
import type { AutomationPauseCode } from "./automationTypes";

const MAX_REASON_LENGTH = 500;

export class AutomationPauser {
  constructor(private readonly automations: Pick<AutomationDao, "transition">, private readonly notify: (input: { automationId: string; revision: number; taskId: string; projectId: string; reason: string }) => Promise<void>) {}
  async pause(record: AutomationRecord, code: AutomationPauseCode, fullReason: string) {
    const reason = fullReason.length > MAX_REASON_LENGTH ? `${fullReason.slice(0, MAX_REASON_LENGTH - 1)}…` : fullReason;
    const updated = await this.automations.transition({ id: record.id, revision: record.revision, next: { state: "paused", stage: record.stage, pauseCode: code, pauseReason: reason }, event: { kind: "paused", stage: record.stage, detail: reason } });
    if (updated) await this.notify({ automationId: record.id, revision: updated.revision, taskId: record.taskId, projectId: record.projectId, reason });
    return updated;
  }
}
