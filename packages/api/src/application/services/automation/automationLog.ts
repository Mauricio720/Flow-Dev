import type { AutomationStage } from "./automationTypes";

export type AutomationLogEntry = { event: `automation.${string}`; automationId: string; taskId: string; stage: AutomationStage; round: number | null; code?: string; durationMs?: number };

type LoggedAutomation = { id: string; taskId: string; stage: AutomationStage; createdAt: Date };
type LogDetails = { event: string; code: string; at: Date; round?: number | null };

export function automationLogEntry(record: LoggedAutomation, details: LogDetails): AutomationLogEntry {
  const durationMs = Math.max(0, details.at.getTime() - record.createdAt.getTime());
  return { event: `automation.${details.event}`, automationId: record.id, taskId: record.taskId, stage: record.stage, round: details.round ?? null, code: details.code, durationMs };
}

export function automationLog(write: (entry: AutomationLogEntry) => void, entry: AutomationLogEntry) {
  write(entry);
}

export function writeAutomationLog(entry: AutomationLogEntry) {
  console.info("[automation]", JSON.stringify(entry));
}
