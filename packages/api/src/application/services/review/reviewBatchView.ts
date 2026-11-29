import type { AgentChoice, SessionAgent } from "../../terminal/sessionAgentCatalog";
import type { ReviewFixBatchRow } from "../../database/dao/reviewFixBatchDao";
import type { ReviewCycleState } from "./reviewCycleTypes";
import { resolveBatchChoice, type FixChoices } from "./reviewFixChoices";

export type ReviewBatchState = "pending" | "running" | "failed" | "done" | "skipped";
export type ReviewBatchView = { position: number; number: number | null; label: string; complexity: string | null; findings: string; choice: AgentChoice; state: ReviewBatchState; sessionId: string | null };
export type ReviewStepBatch = { position: number; total: number; number: number | null; label: string; agent: SessionAgent };
type BatchViewInput = { rows: ReviewFixBatchRow[]; cycleState: ReviewCycleState; fixes: FixChoices };

const FAILED_CYCLE_STATE = "failed";
const RUNNING_BATCH_STATE = "running";

function batchState(row: ReviewFixBatchRow, cycleState: ReviewCycleState): ReviewBatchState {
  if (row.state === RUNNING_BATCH_STATE && cycleState === FAILED_CYCLE_STATE) return "failed";
  return row.state;
}

function batchView(row: ReviewFixBatchRow, input: BatchViewInput): ReviewBatchView {
  const choice = resolveBatchChoice({ label: row.label, fixes: input.fixes });
  return { position: row.position, number: row.number, label: row.label, complexity: row.complexity, findings: row.findings, choice, state: batchState(row, input.cycleState), sessionId: row.sessionId };
}

export function roundBatches(input: BatchViewInput & { round: number }): ReviewBatchView[] {
  return input.rows.filter((row) => row.round === input.round).map((row) => batchView(row, input));
}

export function stepBatch(input: { rows: ReviewFixBatchRow[]; fixes: FixChoices }): ReviewStepBatch | null {
  const running = input.rows.find((row) => row.state === RUNNING_BATCH_STATE);
  if (!running) return null;
  const total = input.rows.filter((row) => row.round === running.round).length;
  const { agent } = resolveBatchChoice({ label: running.label, fixes: input.fixes });
  return { position: running.position, total, number: running.number, label: running.label, agent };
}
