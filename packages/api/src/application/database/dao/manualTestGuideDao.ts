export type ManualTestGuideState = "queued" | "generating" | "ready" | "failed";
export type ManualTestGuideTrigger = "tasks_completed" | "direct_finished" | "review_fixed" | "qa_fixed";
export type ManualTestPrepare = { url: string | null; steps: string[] };
export type ManualTestGuideRecord = {
  id: string;
  taskId: string;
  projectId: string;
  hostId: string;
  trigger: ManualTestGuideTrigger;
  sourceSessionId: string | null;
  sourceCycleId: string | null;
  actorId: string;
  agent: string;
  model: string;
  effort: string;
  state: ManualTestGuideState;
  sessionId: string | null;
  content: string | null;
  prepareSteps: ManualTestPrepare | null;
  reason: string | null;
  revision: number;
  createdAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
};
export type NewManualTestGuide = Pick<ManualTestGuideRecord, "taskId" | "projectId" | "hostId" | "trigger" | "sourceSessionId" | "sourceCycleId" | "actorId" | "agent" | "model" | "effort" | "state">;

export interface ManualTestGuideDao {
  insert(input: NewManualTestGuide): Promise<ManualTestGuideRecord | null>;
  attachSession(input: { id: string; sessionId: string; revision: number }): Promise<boolean>;
  finishReady(input: { id: string; content: string; prepare: ManualTestPrepare | null; revision: number }): Promise<boolean>;
  finishFailed(input: { id: string; reason: string; revision: number }): Promise<boolean>;
  promoteQueued(taskId: string): Promise<ManualTestGuideRecord | null>;
  findLatest(taskId: string): Promise<ManualTestGuideRecord | null>;
  findLatestReady(taskId: string): Promise<ManualTestGuideRecord | null>;
  findFirst(taskId: string): Promise<ManualTestGuideRecord | null>;
  listGeneratingByHost(hostId: string): Promise<ManualTestGuideRecord[]>;
}
