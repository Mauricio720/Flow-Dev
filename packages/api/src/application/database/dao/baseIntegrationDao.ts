export type BaseIntegrationMoment = "start" | "regression" | "publication" | "opened";
export type BaseIntegrationResult = "current" | "integrated" | "resolving" | "resolved" | "failed" | "conflict" | "kept_local" | "unavailable";
export type BaseFileDecision = "trabalho" | "base" | "combinado";
export type BaseIntegrationFile = { path: string; decision: BaseFileDecision | null; reason: string | null };
export type ConflictingPullRequest = { number: number; title: string; files: string[] };
export type BaseIntegrationRecord = {
  id: string; taskId: string; cycleId: string | null; round: number | null; publicationId: string | null;
  moment: BaseIntegrationMoment; baseBranch: string; baseSha: string | null; result: BaseIntegrationResult;
  files: BaseIntegrationFile[]; extraFiles: string[]; pullRequests: ConflictingPullRequest[] | null;
  backupRef: string | null; mergedTree: string | null; failure: string | null; createdAt: Date; finishedAt: Date | null;
};
export type NewBaseIntegration = Omit<BaseIntegrationRecord, "id" | "createdAt" | "finishedAt"> & { id?: string; createdAt?: Date; finishedAt?: Date };
export type FinishBaseIntegration = { id: string; result: Exclude<BaseIntegrationResult, "resolving">; baseSha?: string | null; files?: BaseIntegrationFile[]; extraFiles?: string[]; pullRequests?: ConflictingPullRequest[] | null; backupRef?: string | null; mergedTree?: string | null; failure?: string | null; finishedAt?: Date };

export type AbandonedBaseIntegration = { taskId: string; projectId: string; cycleId: string; operatorId: string; failure: string | null };

export interface BaseIntegrationDao {
  insert(input: NewBaseIntegration): Promise<BaseIntegrationRecord | "already_resolving">;
  finish(input: FinishBaseIntegration): Promise<BaseIntegrationRecord | null>;
  setFiles(input: { id: string; files: BaseIntegrationFile[]; baseSha?: string; backupRef?: string; mergedTree?: string }): Promise<void>;
  setPullRequests(input: { id: string; pullRequests: ConflictingPullRequest[] | null }): Promise<void>;
  openForTask(taskId: string): Promise<BaseIntegrationRecord | null>;
  listAbandonedForHost(hostId: string): Promise<AbandonedBaseIntegration[]>;
  latest(input: { taskId: string; moment: BaseIntegrationMoment }): Promise<BaseIntegrationRecord | null>;
  listForCycle(cycleId: string): Promise<BaseIntegrationRecord[]>;
  idsForTask(taskId: string): Promise<string[]>;
}
