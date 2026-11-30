import type { AgentChoice } from "../../terminal/sessionAgentCatalog";

export type ReviewFixLabelRow = { label: string; agent: AgentChoice["agent"]; model: string; effort: string; chosen: boolean; sessionId: string | null };
export type ReviewFixBatchRow = { id: string; round: number; position: number; number: number | null; label: string; complexity: string | null; findings: string; state: "pending" | "running" | "done" | "skipped"; sessionId: string | null; startedAt: Date | null; finishedAt: Date | null };
export type ReviewFixBatchInput = Pick<ReviewFixBatchRow, "position" | "number" | "label" | "complexity" | "findings">;

export interface ReviewFixBatchDao {
  saveChosenLabels(input: { cycleId: string; labels: { label: string; choice: AgentChoice }[] }): Promise<void>;
  saveBatches(input: { cycleId: string; round: number; batches: ReviewFixBatchInput[] }): Promise<void>;
  fixLabel(input: { cycleId: string; label: string }): Promise<ReviewFixLabelRow | null>;
  ensureLabel(input: { cycleId: string; label: string; choice: AgentChoice }): Promise<ReviewFixLabelRow>;
  setLabelSession(input: { cycleId: string; label: string; sessionId: string }): Promise<void>;
  startBatch(input: { cycleId: string; batchId: string; sessionId: string | null; at: Date }): Promise<void>;
  failBatchHandover(input: { cycleId: string; finishedBatchId: string; nextBatchId: string; at: Date }): Promise<void>;
  replaceRunningBatchSession(input: { cycleId: string; batchId: string; sessionId: string; at: Date }): Promise<void>;
  advanceBatch(input: { cycleId: string; revision: number; finished: { batchId: string; at: Date }; next: { batchId: string; sessionId: string }; stepStartedAt: Date }): Promise<boolean>;
  finishBatch(input: { cycleId: string; batchId: string; at: Date }): Promise<void>;
  skipPending(cycleId: string): Promise<void>;
  listLabels(cycleId: string): Promise<ReviewFixLabelRow[]>;
  listBatches(cycleId: string): Promise<ReviewFixBatchRow[]>;
  runningBatch(cycleId: string): Promise<ReviewFixBatchRow | null>;
}
