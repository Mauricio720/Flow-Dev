import type { AutomationDao, AutomationNext, AutomationRecord } from "../../database/dao/automationDao";

type RetryDetails = { round?: number | null; next?: AutomationNext };

export class AutomationRetry {
  constructor(private readonly automations: Pick<AutomationDao, "transition">) {}
  record(record: AutomationRecord, details: RetryDetails = {}) {
    const next = { ...details.next, stageRetries: record.stageRetries + 1 };
    return this.automations.transition({ id: record.id, revision: record.revision, next, event: { kind: "retried", stage: record.stage, round: details.round ?? null, actorId: null } });
  }
}
