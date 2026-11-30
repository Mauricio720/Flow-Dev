import type { ReviewCycleWorkerDao, ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewFixBatches } from "./reviewFixBatches";
import type { ReviewStageLoader, LoadedExecutionStage } from "./reviewStageLoader";
import { stageDocumentPath } from "./reviewPrompts";
import { REVIEW_REPORT_NOT_FOUND, stageNotUpdatedReason } from "./reviewCopy";

type BatchTurnDeps = { cycles: Pick<ReviewCycleWorkerDao, "previousReportPath">; loader: Pick<ReviewStageLoader, "execution">; fixes: Pick<ReviewFixBatches, "running" | "advance">; now: () => Date };
export type BatchTurnResult = { loaded: LoadedExecutionStage; batch: Awaited<ReturnType<ReviewFixBatches["running"]>> };

export class ReviewStepBatchTurn {
  constructor(private readonly deps: BatchTurnDeps) {}

  async run(cycle: ReviewCycleRecord, turn: ReviewSessionTurn): Promise<BatchTurnResult | null> {
    const batch = await this.deps.fixes.running(cycle.id);
    let loaded = await this.deps.loader.execution(cycle, turn, batch?.number ?? null, batch !== null);
    if (!loaded.ok && batch?.number !== null && batch) loaded = { ok: false, reason: stageNotUpdatedReason({ stagePath: stageDocumentPath(cycle.tasksFolder), batch: { number: batch.number, label: batch.label } }) };
    if (!loaded.ok || !batch || loaded.stage !== "review") return { loaded, batch };
    const reportPath = await this.deps.cycles.previousReportPath({ cycleId: cycle.id, round: cycle.round + 1 });
    if (!reportPath) return { loaded: { ok: false, reason: REVIEW_REPORT_NOT_FOUND }, batch };
    const result = await this.deps.fixes.advance({ cycle, batch, reportPath, at: this.deps.now() });
    return result === "finished" ? { loaded, batch } : null;
  }
}
