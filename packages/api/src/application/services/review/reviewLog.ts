import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { SessionLog } from "../terminal/sessionLog";
import type { CycleStepRole, ReviewCycleKind, ReviewStage } from "./reviewCycleTypes";

export type ReviewLogEvent = "cycle_started" | "step_opened" | "step_continued" | "stage_read" | "step_failed" | "cycle_finished" | "cycle_accepted" | "qa_images_captured" | "batch_started" | "batch_finished" | "batches_unreadable";
export type ReviewLogFields = { cycleId: string; taskId: string; kind?: ReviewCycleKind; round: number; role?: CycleStepRole; sessionId?: string | null; durationMs?: number; stage?: ReviewStage | string | null; reportPath?: string | null; reason?: string; position?: number; number?: number | null; label?: string; imageCount?: number; bugImageCount?: number; imageFailures?: number; failureOutside?: number; failureNotFound?: number; failureNotImage?: number; failureTooLarge?: number; failureLimit?: number; actorId?: string; previousState?: ReviewCycleRecord["state"]; acceptedAt?: string };
export type StageReadLog = { cycle: ReviewCycleRecord; role: CycleStepRole; sessionId: string; stage: ReviewStage | string; reportPath: string | null; at: Date };

const REVIEW_LOG_PREFIX = "[review]";
const MINIMUM_DURATION_MS = 0;

export function elapsedMs(from: Date, to: Date) {
  return Math.max(MINIMUM_DURATION_MS, to.getTime() - from.getTime());
}

export function logReview(log: SessionLog, event: ReviewLogEvent, fields: ReviewLogFields) {
  log.info(`${REVIEW_LOG_PREFIX} ${event}`, fields);
}

export function logStageRead(log: SessionLog, input: StageReadLog) {
  const { cycle, role, sessionId, stage, reportPath, at } = input;
  logReview(log, "stage_read", { cycleId: cycle.id, taskId: cycle.taskId, kind: cycle.kind, round: cycle.round, role, sessionId, stage, reportPath, durationMs: elapsedMs(cycle.stepStartedAt ?? cycle.startedAt, at) });
}
