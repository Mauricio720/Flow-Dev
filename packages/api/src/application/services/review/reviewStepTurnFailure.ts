import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { SessionLog } from "../terminal/sessionLog";
import { elapsedMs, logReview } from "./reviewLog";
import { recordReviewFailure } from "./reviewNotification";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

export async function failReviewTurn(input: { cycles: Pick<ReviewCycleWorkerDao, "transition">; cycle: ReviewCycleRecord; sessionId: string; reason: string; turnEndedAt: Date; at: Date; log: SessionLog; notifications?: WorkNotificationRecorder; batch?: { number: number | null; label: string } }) {
  const { cycles, cycle, sessionId, reason, turnEndedAt, at, log, batch, notifications } = input;
  const updated = await cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "failed", stepRole: cycle.stepRole, round: cycle.round, stepStartedAt: turnEndedAt, failure: reason } });
  if (!updated) return;
  await recordReviewFailure({ notifications, cycle, detail: reason });
  logReview(log, "step_failed", { cycleId: cycle.id, taskId: cycle.taskId, round: cycle.round, role: cycle.stepRole, sessionId, durationMs: elapsedMs(cycle.stepStartedAt!, at), reason, ...(batch ? { number: batch.number, label: batch.label } : {}) });
}
