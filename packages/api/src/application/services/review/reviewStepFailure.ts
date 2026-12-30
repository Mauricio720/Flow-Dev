import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { SessionLog } from "../terminal/sessionLog";
import { TaskError } from "../tasks/taskErrors";
import { terminalMessage } from "../terminal/terminalErrorCatalog";
import type { CycleStepRole } from "./reviewCycleTypes";
import { SESSION_STEP_INTERRUPTED } from "./reviewCopy";
import { elapsedMs, logReview } from "./reviewLog";
import type { ReviewFixBatchDao } from "../../database/dao/reviewFixBatchDao";
import { stageNotUpdatedReason } from "./reviewCopy";
import { stageDocumentPath } from "./reviewPrompts";
import { recordReviewFailure } from "./reviewNotification";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

export type ReviewStepFailureDeps = { cycles: Pick<ReviewCycleWorkerDao, "sessionTurn" | "transition">; batches: Pick<ReviewFixBatchDao, "runningBatch">; now: () => Date; log: SessionLog; notifications?: WorkNotificationRecorder };

export class ReviewStepFailure {
  constructor(private readonly deps: ReviewStepFailureDeps) {}
  async run(cycle: ReviewCycleRecord) {
    if (!cycle.stepStartedAt || cycle.pendingAction || cycle.state === "failed") return;
    const sessionId = cycle.stepRole === "execute" || cycle.stepRole === "integrate" ? cycle.executeSessionId : cycle.reviewSessionId;
    if (!sessionId) return;
    const turn = await this.deps.cycles.sessionTurn(sessionId);
    const batch = cycle.stepRole === "execute" ? await this.deps.batches.runningBatch(cycle.id) : null;
    const reason = sessionFailureReason(turn, cycle.stepStartedAt, batch ? stageNotUpdatedReason({ stagePath: stageDocumentPath(cycle.tasksFolder), batch: batch.number === null ? undefined : { number: batch.number, label: batch.label } }) : null);
    if (reason) await this.persist({ cycle, role: cycle.stepRole, sessionId, reason, at: this.deps.now(), batch });
  }
  async failOpen(input: { cycle: ReviewCycleRecord; role: CycleStepRole; error: unknown; at: Date }) {
    const { cycle, role, error, at } = input;
    await this.persist({ cycle, role, sessionId: null, reason: openFailureMessage(error), at, batch: null });
  }
  private async persist(input: { cycle: ReviewCycleRecord; role: CycleStepRole; sessionId: string | null; reason: string; at: Date; batch: Awaited<ReturnType<ReviewFixBatchDao["runningBatch"]>> }) {
    const { cycle, role, sessionId, reason, at, batch } = input;
    const updated = await this.deps.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "failed", stepRole: role, round: cycle.round, stepStartedAt: cycle.stepStartedAt ?? at, failure: reason } });
    if (!updated) return;
    await recordReviewFailure({ notifications: this.deps.notifications, cycle, detail: reason });
    logReview(this.deps.log, "step_failed", { cycleId: cycle.id, taskId: cycle.taskId, round: cycle.round, role, sessionId, durationMs: elapsedMs(cycle.stepStartedAt ?? cycle.startedAt, at), reason, ...(batch ? { number: batch.number, label: batch.label } : {}) });
  }
}

function sessionFailureReason(turn: ReviewSessionTurn | null, startedAt: Date, batchReason: string | null) {
  if (!turn) return null;
  if (turn.status === "launch_failed" || turn.launchFailedAt) return turn.launchError ?? SESSION_STEP_INTERRUPTED;
  if (turn.interruptRequestedAt && turn.interruptRequestedAt > startedAt) return SESSION_STEP_INTERRUPTED;
  if (turn.status === "interrupted" && turn.lastSignalAt > startedAt) return stopReason(turn, startedAt);
  return turn.status === "ended" ? stopReason(turn, startedAt, batchReason) : null;
}

function stopReason(turn: ReviewSessionTurn, startedAt: Date, batchReason: string | null = null) {
  const limit = turn.usageLimitNote;
  if (limit && limit.at > startedAt) return limit.content;
  return batchReason ?? SESSION_STEP_INTERRUPTED;
}

export function openFailureMessage(error: unknown) {
  if (error instanceof TaskError) return error.fieldErrors?.message ?? terminalMessage(error.reason, error.fieldErrors) ?? error.message;
  return error instanceof Error ? error.message : String(error);
}
