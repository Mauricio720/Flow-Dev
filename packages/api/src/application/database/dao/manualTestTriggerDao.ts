export type ManualTestSessionCandidate = {
  taskId: string;
  projectId: string;
  sessionId: string;
  purpose: string;
  route: string;
  agent: string;
  model: string | null;
  effort: string | null;
  settledAt: Date;
};

export type ManualTestCycleCandidate = {
  taskId: string;
  projectId: string;
  sessionId: string;
  cycleId: string;
  kind: "review" | "qa";
  settledAt: Date;
};

export interface ManualTestTriggerDao {
  settledSessions(hostId: string): Promise<ManualTestSessionCandidate[]>;
  settledCycles(hostId: string): Promise<ManualTestCycleCandidate[]>;
}
