import type { AutomationEventRecord, AutomationRecord } from "../../database/dao/automationDao";
import type { AutomationStage } from "./automationTypes";
import type { AutomationSituation } from "./automationSituationTypes";
import { lockedStages } from "./automationConfigChange";

export type AutomationEventView = { kind: string; stage: AutomationStage; round: number | null; detail: string | null; actorId: string | null; createdAt: string };
export type AutomationView = Omit<AutomationRecord, "createdAt" | "updatedAt" | "endedAt"> & { round: number | null; lockedStages: AutomationStage[]; needsAnswer: boolean; sessionId: string | null; pause: { code: string; reason: string; by: string | null; decideAt: AutomationStage | null } | null; prUrl: string | null; events: AutomationEventView[] };
export type AutomationGetView = { eligibility: { available: boolean; reason: string | null }; requiresCriteriaApproval: boolean; requiresPlan: boolean; route: "plan" | "direct"; defaults: AutomationRecord["config"]; automation: AutomationView | null };

export function automationView(record: AutomationRecord, events: AutomationEventRecord[] = [], situation?: AutomationSituation): AutomationView {
  return { ...record, round: roundAt(record.stage, situation), lockedStages: lockedStages(record.stage), needsAnswer: situation?.needsAnswer ?? false, sessionId: situation?.sessionId ?? null, pause: record.state === "paused" ? { code: record.pauseCode!, reason: record.pauseReason!, by: record.pausedBy, decideAt: decidedInStage(record) ? record.stage : null } : null, prUrl: situation?.publication?.prUrl ?? null, events: events.map((event) => ({ ...event, createdAt: event.createdAt.toISOString() })) };
}

function decidedInStage({ pauseCode, stage }: Pick<AutomationRecord, "pauseCode" | "stage">) {
  if (pauseCode === "caveats" || pauseCode === "criteria_blocked") return true;
  return pauseCode === "round_limit" && (stage === "regression" || stage === "execution");
}

function roundAt(stage: AutomationStage, situation?: AutomationSituation) {
  if (!situation) return null;
  if (stage === "review") return situation.review?.round ?? null;
  if (stage === "qa") return situation.qa?.round ?? null;
  if (stage === "regression") return situation.regression?.round ?? null;
  return null;
}
