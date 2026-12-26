import type { AutomationConfig, AutomationEventKind, AutomationPauseCode, AutomationStage, AutomationStageRules, AutomationState } from "../../services/automation/automationTypes";

export type AutomationRecord = {
  id: string; taskId: string; projectId: string; hostId: string; startedBy: string; state: AutomationState; stage: AutomationStage;
  config: AutomationConfig; stageRules: AutomationStageRules; stageRetries: number; sequence: number; pauseCode: AutomationPauseCode | null;
  pauseReason: string | null; pausedBy: string | null; publicationId: string | null; revision: number; requestKey: string;
  createdAt: Date; updatedAt: Date; endedAt: Date | null;
};
export type AutomationEventRecord = { id: string; automationId: string; kind: AutomationEventKind; stage: AutomationStage; round: number | null; detail: string | null; actorId: string | null; createdAt: Date };
export type NewAutomation = Pick<AutomationRecord, "taskId" | "projectId" | "hostId" | "startedBy" | "state" | "stage" | "config" | "stageRules" | "requestKey">;
export type NewAutomationEvent = Pick<AutomationEventRecord, "kind" | "stage"> & Partial<Pick<AutomationEventRecord, "round" | "detail" | "actorId">>;
export type AutomationNext = Partial<Pick<AutomationRecord, "state" | "stage" | "config" | "stageRules" | "stageRetries" | "sequence" | "pauseCode" | "pauseReason" | "pausedBy" | "publicationId" | "endedAt" | "hostId" | "startedBy">>;

export interface AutomationDao {
  create(input: NewAutomation): Promise<AutomationRecord>;
  findActive(taskId: string): Promise<AutomationRecord | null>;
  findLatest(taskId: string): Promise<AutomationRecord | null>;
  findByRequestKey(userId: string, requestKey: string): Promise<AutomationRecord | null>;
  listForHost(hostId: string): Promise<AutomationRecord[]>;
  transition(input: { id: string; revision: number; next: AutomationNext; event?: NewAutomationEvent }): Promise<AutomationRecord | null>;
  events(automationId: string): Promise<AutomationEventRecord[]>;
  roundLimitFor(taskId: string): Promise<number | null>;
  publicationOwner(input: { taskId: string; publicationId: string; requestKey: string }): Promise<{ automationId: string } | null>;
}
