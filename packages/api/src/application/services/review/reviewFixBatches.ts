import type { ReviewFixBatchDao, ReviewFixBatchInput, ReviewFixBatchRow } from "../../database/dao/reviewFixBatchDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewMessenger } from "./reviewMessenger";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { SessionLog } from "../terminal/sessionLog";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { parseFixBatches } from "./reviewFixBatchParser";
import { WHOLE_REPORT_LABEL } from "./reviewFixChoices";
import { batchCaveatsPrompt, batchContinuePrompt } from "./reviewPrompts";
import { elapsedMs, logReview } from "./reviewLog";
import { nextBatchSession } from "./reviewFixBatchSession";
import { startBatch } from "./reviewFixBatchStart";

const ADVANCE_REVISION_STEP = 1;

export type ReviewFixMode = "fail" | "caveats";
export type ReviewFixPlan = { mode: ReviewFixMode; batches: ReviewFixBatchRow[] };
type PlanInput = { cycle: ReviewCycleRecord; round: number; reportVersionId: string; mode: ReviewFixMode };
type PlanDeps = { reports: Pick<ReviewCycleWorkerDao, "reportVersionContent" | "transition" | "sessionTurn" | "roundReviewReport">; batches: ReviewFixBatchDao; open: Pick<ReviewStepOpen, "open">; messenger: Pick<ReviewMessenger, "send">; log: SessionLog; now: () => Date };

export class ReviewFixBatches {
  constructor(private readonly deps: PlanDeps) {}

  async plan(input: PlanInput): Promise<ReviewFixPlan> {
    if ((await this.deps.batches.listLabels(input.cycle.id)).length === 0) return { mode: input.mode, batches: [] };
    const content = await this.deps.reports.reportVersionContent({ taskId: input.cycle.taskId, reportVersionId: input.reportVersionId });
    const parsed = content === null ? { readable: false as const, reason: "Versão capturada do relatório indisponível." } : parseFixBatches(content);
    if (!parsed.readable) this.logUnreadable(input, parsed.reason);
    const batches = parsed.readable ? parsed.batches : wholeReportBatch();
    await this.deps.batches.saveBatches({ cycleId: input.cycle.id, round: input.round, batches });
    await this.ensureLabels(input.cycle, batches);
    const stored = (await this.deps.batches.listBatches(input.cycle.id)).filter((batch) => batch.round === input.round);
    return { mode: input.mode, batches: stored };
  }

  running(cycleId: string) {
    return this.deps.batches.runningBatch(cycleId);
  }

  async start(input: { cycle: ReviewCycleRecord; batch: ReviewFixBatchRow; prompt: string }): Promise<string | null> {
    return startBatch({ ...input, reports: this.deps.reports, batches: this.deps.batches, open: this.deps.open, messenger: this.deps.messenger, log: this.deps.log, now: this.deps.now });
  }

  async advance(input: { cycle: ReviewCycleRecord; batch: ReviewFixBatchRow; reportPath: string; at: Date }): Promise<"advanced" | "finished" | "stale"> {
    const next = (await this.deps.batches.listBatches(input.cycle.id)).find((item) => item.round === input.batch.round && item.position > input.batch.position && item.state === "pending");
    if (!next) {
      await this.deps.batches.finishBatch({ cycleId: input.cycle.id, batchId: input.batch.id, at: input.at });
      logBatch(this.deps.log, "batch_finished", input.cycle, input.batch, input.batch.sessionId ?? input.cycle.executeSessionId ?? "", elapsedMs(input.batch.startedAt ?? input.cycle.stepStartedAt ?? input.cycle.startedAt, input.at));
      return "finished";
    }
    const roundReport = await this.deps.reports.roundReviewReport({ cycleId: input.cycle.id, number: input.batch.round });
    const mode = roundReport?.verdict === "caveats" ? "caveats" : "fail";
    const opened = await nextBatchSession({ cycle: input.cycle, current: input.batch, next, reportPath: input.reportPath, mode, at: input.at, batches: this.deps.batches, cycles: this.deps.reports, open: this.deps.open });
    if (!opened) {
      await this.deps.batches.failBatchHandover({ cycleId: input.cycle.id, finishedBatchId: input.batch.id, nextBatchId: next.id, at: input.at });
      return "stale";
    }
    const { sessionId, revision, message } = opened;
    const advanced = await this.deps.batches.advanceBatch({ cycleId: input.cycle.id, revision, finished: { batchId: input.batch.id, at: input.at }, next: { batchId: next.id, sessionId }, stepStartedAt: input.at });
    if (!advanced) return "stale";
    await this.deps.batches.setLabelSession({ cycleId: input.cycle.id, label: next.label, sessionId });
    logBatch(this.deps.log, "batch_finished", input.cycle, input.batch, input.batch.sessionId ?? "", elapsedMs(input.batch.startedAt ?? input.cycle.stepStartedAt ?? input.cycle.startedAt, input.at));
    logBatch(this.deps.log, "batch_started", input.cycle, next, sessionId, elapsedMs(input.at, this.deps.now()));
    if (message) await this.deps.messenger.send({ cycle: { ...input.cycle, revision: revision + ADVANCE_REVISION_STEP }, role: "execute", sessionId, content: mode === "caveats" ? batchCaveatsPrompt({ reportPath: input.reportPath, batchNumber: next.number ?? 1 }) : batchContinuePrompt({ reportPath: input.reportPath, batchNumber: next.number ?? 1 }), round: input.batch.round, startedAt: input.at });
    return "advanced";
  }

  private async ensureLabels(cycle: ReviewCycleRecord, batches: ReviewFixBatchInput[]) {
    for (const label of new Set(batches.map((batch) => batch.label))) {
      if (await this.deps.batches.fixLabel({ cycleId: cycle.id, label })) continue;
      await this.deps.batches.ensureLabel({ cycleId: cycle.id, label, choice: cycle.executor });
    }
  }

  private logUnreadable(input: PlanInput, reason: string) {
    logReview(this.deps.log, "batches_unreadable", { cycleId: input.cycle.id, taskId: input.cycle.taskId, round: input.round, reason });
  }

}

function logBatch(log: SessionLog, event: "batch_started" | "batch_finished", cycle: ReviewCycleRecord, batch: ReviewFixBatchRow, sessionId: string, durationMs: number) {
  logReview(log, event, { cycleId: cycle.id, taskId: cycle.taskId, round: batch.round, position: batch.position, number: batch.number, label: batch.label, sessionId, durationMs });
}

function wholeReportBatch(): ReviewFixBatchInput[] {
  return [{ position: 1, number: null, label: WHOLE_REPORT_LABEL, complexity: null, findings: "" }];
}
