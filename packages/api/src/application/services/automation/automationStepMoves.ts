import type { AutomationRecord } from "../../database/dao/automationDao";
import { automationLog, automationLogEntry } from "./automationLog";
import { automationRequestKey } from "./automationRequestKeys";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationStepDeps } from "./automationStepDeps";
import type { AutomationPauseCode, AutomationStage } from "./automationTypes";

const NOT_PAUSED = { pauseCode: null, pauseReason: null, pausedBy: null };

export class AutomationStepMoves {
  constructor(private readonly deps: AutomationStepDeps) {}

  async pause(record: AutomationRecord, code: AutomationPauseCode, reason: string) {
    const updated = await this.deps.pauser.pause(record, code, reason);
    if (updated) this.report(record, { event: "paused", code });
  }

  async resume(record: AutomationRecord) {
    const updated = await this.deps.automations.transition({ id: record.id, revision: record.revision, next: { state: "running", ...NOT_PAUSED, stageRetries: 0 } });
    if (updated) this.report(record, { event: "resumed", code: "auto" });
  }

  async adopt(record: AutomationRecord, stage: AutomationStage) {
    const stageRules = { roundLimit: record.config.roundLimit, acceptCaveats: record.config.acceptCaveats };
    const updated = await this.deps.automations.transition({ id: record.id, revision: record.revision, next: { stage, stageRules, stageRetries: 0 } });
    if (updated) this.report({ ...record, stage }, { event: "stage_started", code: "adopted" });
  }

  async complete(record: AutomationRecord, situation: AutomationSituation) {
    const publicationId = ownPublicationId(record, situation);
    const next = { state: "completed" as const, ...NOT_PAUSED, endedAt: this.deps.now(), ...(publicationId ? { publicationId } : {}) };
    const updated = await this.deps.automations.transition({ id: record.id, revision: record.revision, next });
    if (updated) this.report(record, { event: "completed", code: situation.publication?.state === "opened" ? "pr_opened" : "no_pending_stage" });
  }

  report(record: AutomationRecord, details: { event: string; code: string; round?: number | null }) {
    automationLog(this.deps.log, automationLogEntry(record, { ...details, at: this.deps.now() }));
  }
}

function ownPublicationId(record: AutomationRecord, { publication }: AutomationSituation) {
  if (publication?.state !== "opened") return null;
  const ownKey = automationRequestKey({ automationId: record.id, sequence: record.sequence });
  return publication.requestKey === ownKey ? publication.id ?? null : null;
}
